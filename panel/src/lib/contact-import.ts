import type { ContactStatus } from "./constants";

export const CONTACT_FIELDS = [
  { key: "name", label: "Nombre", required: true, hints: ["nombre", "name", "cliente", "contacto", "razon social", "razón social", "full name"] },
  { key: "lastName", label: "Apellidos", hints: ["apellido", "apellidos", "last name", "surname"] },
  { key: "email", label: "Email", hints: ["email", "e-mail", "correo", "mail"] },
  { key: "phone", label: "Teléfono", hints: ["telefono", "teléfono", "movil", "móvil", "phone", "tel", "whatsapp", "celular"] },
  { key: "company", label: "Empresa", hints: ["empresa", "company", "compañia", "compañía", "negocio", "organizacion", "organización"] },
  { key: "status", label: "Estado", hints: ["estado", "status", "etapa", "fase", "stage"] },
  { key: "notes", label: "Notas", hints: ["nota", "notas", "comentario", "comentarios", "observaciones", "notes"] },
] as const;

export type FieldKey = (typeof CONTACT_FIELDS)[number]["key"];
export type Mapping = Partial<Record<FieldKey, number>>;

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();

/** Adivina qué columna corresponde a cada campo según el nombre de la cabecera. */
export function guessMapping(headers: string[]): Mapping {
  const mapping: Mapping = {};
  const used = new Set<number>();
  for (const field of CONTACT_FIELDS) {
    const idx = headers.findIndex((h, i) => !used.has(i) && field.hints.some((hint) => norm(h) === norm(hint)));
    const loose =
      idx >= 0 ? idx : headers.findIndex((h, i) => !used.has(i) && field.hints.some((hint) => norm(h).includes(norm(hint))));
    if (loose >= 0) {
      mapping[field.key] = loose;
      used.add(loose);
    }
  }
  return mapping;
}

/** Traduce el texto de estado del CRM de origen a los estados del panel. */
export function normalizeStatus(value: string | undefined | null): ContactStatus {
  const v = norm(value ?? "");
  if (!v) return "nuevo";
  if (/(perdid|lost|descart|baja|rechaz)/.test(v)) return "perdido";
  if (/(client|ganad|won|cerrad|activo|compr)/.test(v)) return "cliente";
  if (/(propuest|presupuest|oferta|negoci|proposal)/.test(v)) return "propuesta";
  if (/(contactad|seguimiento|llamad|contacted|interesad)/.test(v)) return "contactado";
  return "nuevo";
}
