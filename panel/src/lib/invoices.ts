import sharp from "sharp";
import { aiEnabled, describeAiError, extractInvoice } from "./ai";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./constants";
import { db } from "./db";
import { parseDateInput, round2 } from "./format";
import { readStoredFile, saveFile } from "./storage";

export type InvoiceType = "gasto" | "ingreso";

/** Normaliza el archivo: las fotos se giran según EXIF, se reducen y se pasan a JPEG. */
export async function prepareUpload(data: Buffer, mimeType: string) {
  if (mimeType === "application/pdf") return { data, mimeType, ext: "pdf" };
  const jpeg = await sharp(data).rotate().resize({ width: 2200, height: 2200, fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  return { data: jpeg, mimeType: "image/jpeg", ext: "jpg" };
}

/** Lee la factura con IA y devuelve los campos para guardar en la base de datos. */
export async function readInvoiceFields(data: Buffer, mimeType: string, type: InvoiceType) {
  const x = await extractInvoice({ data, mimeType }, type);
  const ivaRate = x.iva_porcentaje ?? 21;
  const irpfRate = x.irpf_porcentaje ?? 0;
  let base = x.base_imponible;
  if (base == null && x.total != null) base = x.total / (1 + ivaRate / 100 - irpfRate / 100);
  base = round2(base ?? 0);
  const ivaAmount = round2(x.iva_importe ?? (base * ivaRate) / 100);
  const irpfAmount = round2(x.irpf_importe ?? (base * irpfRate) / 100);
  const categories: readonly string[] = type === "gasto" ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  return {
    date: parseDateInput(x.fecha) ?? new Date(),
    number: x.numero,
    partyName: type === "gasto" ? x.emisor_nombre : x.receptor_nombre,
    partyNif: type === "gasto" ? x.emisor_nif : x.receptor_nif,
    concept: x.concepto,
    category: categories.includes(x.categoria) ? x.categoria : categories[categories.length - 1],
    base,
    ivaRate,
    ivaAmount,
    irpfRate,
    irpfAmount,
    total: round2(x.total ?? base + ivaAmount - irpfAmount),
    aiError: x.es_factura ? null : "La IA no reconoce este documento como una factura o ticket.",
  };
}

export async function createInvoiceFromFile(opts: {
  data: Buffer;
  mimeType: string;
  fileName: string;
  type: InvoiceType;
  businessId: string | null;
}) {
  const file = await prepareUpload(opts.data, opts.mimeType);
  const now = new Date();
  const folder = `facturas/${now.getFullYear()}`;
  const filePath = await saveFile(folder, file.data, file.ext);

  let fields: Partial<Awaited<ReturnType<typeof readInvoiceFields>>> = { date: now };
  if (aiEnabled()) {
    try {
      fields = await readInvoiceFields(file.data, file.mimeType, opts.type);
    } catch (e) {
      console.error(e);
      fields = { date: now, aiError: describeAiError(e) };
    }
  } else {
    fields = { date: now, aiError: "Lectura automática desactivada: falta ANTHROPIC_API_KEY. Rellena los datos a mano." };
  }

  return db.invoice.create({
    data: {
      ...fields,
      type: opts.type,
      status: "pendiente",
      businessId: opts.businessId,
      filePath,
      fileName: opts.fileName,
      mimeType: file.mimeType,
    },
    include: { business: true },
  });
}

export async function rereadInvoice(id: string) {
  const inv = await db.invoice.findUniqueOrThrow({ where: { id } });
  if (!inv.filePath || !inv.mimeType) throw new Error("Esta factura no tiene archivo");
  const data = await readStoredFile(inv.filePath);
  const fields = await readInvoiceFields(data, inv.mimeType, inv.type as InvoiceType);
  return db.invoice.update({ where: { id }, data: { ...fields, status: "pendiente" } });
}
