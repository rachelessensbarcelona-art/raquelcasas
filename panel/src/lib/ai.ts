import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./constants";

const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

/** Traduce los errores de la API a un mensaje que Raquel pueda entender y resolver. */
export function describeAiError(e: unknown) {
  const retry = "Después pulsa «Volver a leer con IA».";
  if (e instanceof Anthropic.AuthenticationError) return "La clave de la API de Claude no es válida. Revisa ANTHROPIC_API_KEY.";
  if (e instanceof Anthropic.PermissionDeniedError) return "La clave de la API de Claude no tiene permiso para usar este modelo.";
  if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) {
    return `La cuenta de la API de Claude no tiene saldo. Añade crédito en console.anthropic.com (Plans & Billing). ${retry}`;
  }
  if (e instanceof Anthropic.RateLimitError) return `Demasiadas facturas a la vez. Espera un minuto. ${retry}`;
  if (e instanceof Anthropic.InternalServerError) return `La IA está saturada en este momento. Prueba en unos minutos. ${retry}`;
  if (e instanceof Anthropic.APIConnectionError) return `No se ha podido conectar con la IA. Revisa la conexión a internet. ${retry}`;
  if (e instanceof Anthropic.APIError) return `La IA ha devuelto un error (${e.status ?? "sin código"}). ${retry}`;
  if (e instanceof Error) return e.message;
  return "Error al leer con IA.";
}

let client: Anthropic | null = null;
const getClient = () => (client ??= new Anthropic());

type FileInput = { data: Buffer; mimeType: string };

function fileBlock({ data, mimeType }: FileInput): Anthropic.Beta.BetaContentBlockParam {
  const base64 = data.toString("base64");
  if (mimeType === "application/pdf") {
    return { type: "document", source: { type: "base64", media_type: "application/pdf", data: base64 } };
  }
  return {
    type: "image",
    source: { type: "base64", media_type: mimeType as "image/jpeg" | "image/png" | "image/webp", data: base64 },
  };
}

/**
 * Llamada con salida estructurada. `fallbacks: "default"` hace que, si el modelo rechaza
 * la petición por sus filtros de seguridad, la API la reintente sola con otro modelo.
 */
async function extract<T extends z.ZodType>(schema: T, content: Anthropic.Beta.BetaContentBlockParam[], system: string) {
  const response = await getClient().beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system,
    output_config: { effort: "low", format: betaZodOutputFormat(schema) },
    messages: [{ role: "user", content }],
  });
  if (response.stop_reason === "refusal") throw new Error("La IA no ha podido procesar este documento.");
  if (response.stop_reason === "max_tokens") throw new Error("El documento es demasiado largo para leerlo de una vez.");
  if (!response.parsed_output) throw new Error("No se ha podido interpretar la respuesta de la IA.");
  return response.parsed_output as z.infer<T>;
}

const InvoiceSchema = z.object({
  es_factura: z.boolean().describe("true si el documento es una factura, ticket o recibo"),
  fecha: z.string().nullable().describe("Fecha de emisión en formato YYYY-MM-DD"),
  numero: z.string().nullable().describe("Número de factura o ticket"),
  emisor_nombre: z.string().nullable(),
  emisor_nif: z.string().nullable(),
  receptor_nombre: z.string().nullable(),
  receptor_nif: z.string().nullable(),
  concepto: z.string().nullable().describe("Resumen breve de lo facturado (máx. 80 caracteres)"),
  categoria: z.string().describe("Una de las categorías indicadas"),
  base_imponible: z.number().nullable(),
  iva_porcentaje: z.number().nullable().describe("Tipo de IVA principal: 21, 10, 4 o 0"),
  iva_importe: z.number().nullable(),
  irpf_porcentaje: z.number().nullable().describe("Retención de IRPF si aparece (p. ej. 15 o 7), si no 0"),
  irpf_importe: z.number().nullable(),
  total: z.number().nullable(),
});

export type ExtractedInvoice = z.infer<typeof InvoiceSchema>;

export async function extractInvoice(file: FileInput, type: "gasto" | "ingreso") {
  const categories = type === "gasto" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const system = [
    "Eres un asistente contable para una autónoma en España.",
    "Lee la factura o ticket adjunto y extrae sus datos tal como aparecen; no inventes valores: usa null si un dato no se ve.",
    "Importes en euros con punto decimal. Si solo aparece el total con IVA incluido, calcula base e IVA a partir del tipo indicado en el ticket.",
    "Si hay varios tipos de IVA, suma las bases e importes y usa como iva_porcentaje el tipo mayoritario.",
    `Categorías posibles: ${categories.join(", ")}.`,
  ].join("\n");
  const prompt =
    type === "gasto"
      ? "Es un GASTO: una factura o ticket recibido de un proveedor."
      : "Es un INGRESO: una factura emitida por la autónoma a su cliente (el receptor es el cliente).";
  return extract(InvoiceSchema, [fileBlock(file), { type: "text", text: prompt }], system);
}

const ContactsSchema = z.object({
  contactos: z.array(
    z.object({
      nombre: z.string(),
      email: z.string().nullable(),
      telefono: z.string().nullable(),
      empresa: z.string().nullable(),
      notas: z.string().nullable().describe("Cualquier otro dato útil de la fila"),
    }),
  ),
});

/** Extrae una lista de contactos de un PDF (exportación de un CRM, listado, etc.). */
export async function extractContactsFromPdf(data: Buffer) {
  const system =
    "Extraes listados de contactos de documentos. Devuelve una entrada por persona o empresa del documento, sin inventar datos (null si falta).";
  const result = await extract(
    ContactsSchema,
    [fileBlock({ data, mimeType: "application/pdf" }), { type: "text", text: "Extrae todos los contactos de este documento." }],
    system,
  );
  return result.contactos;
}
