export const CONTACT_STATUSES = [
  { value: "nuevo", label: "Nuevo", tone: "bg-slate-100 text-slate-700" },
  { value: "contactado", label: "Contactado", tone: "bg-sky-100 text-sky-800" },
  { value: "propuesta", label: "Propuesta", tone: "bg-amber-100 text-amber-800" },
  { value: "cliente", label: "Cliente", tone: "bg-brand-100 text-brand-800" },
  { value: "perdido", label: "Perdido", tone: "bg-rose-100 text-rose-700" },
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number]["value"];

export function statusMeta(value: string) {
  return CONTACT_STATUSES.find((s) => s.value === value) ?? CONTACT_STATUSES[0];
}

export const EXPENSE_CATEGORIES = [
  "Material y suministros",
  "Software y suscripciones",
  "Publicidad y marketing",
  "Transporte y viajes",
  "Comidas y representación",
  "Teléfono e internet",
  "Alquiler y oficina",
  "Formación",
  "Servicios profesionales",
  "Cuota autónomos / seguros",
  "Otros",
] as const;

export const INCOME_CATEGORIES = ["Venta de productos", "Prestación de servicios", "Otros ingresos"] as const;

export const IVA_RATES = [21, 10, 4, 0];
export const IRPF_RATES = [0, 7, 15];

export const PRIORITIES = [
  { value: "alta", label: "Alta", tone: "bg-rose-100 text-rose-700" },
  { value: "media", label: "Media", tone: "bg-amber-100 text-amber-800" },
  { value: "baja", label: "Baja", tone: "bg-slate-100 text-slate-600" },
] as const;

export function priorityMeta(value: string) {
  return PRIORITIES.find((p) => p.value === value) ?? PRIORITIES[1];
}

export const BUSINESS_COLORS = ["#9a7448", "#131515", "#2563eb", "#9333ea", "#db2777", "#ea580c", "#0d9488", "#ca8a04"];
