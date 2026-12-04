import { z } from "zod";

/** Estados de un lead de la web, en el orden del embudo. */
export const LEAD_STATUSES = [
  { value: "nuevo", label: "Nuevo", tone: "bg-amber-100 text-amber-800" },
  { value: "contactado", label: "Contactado", tone: "bg-sky-100 text-sky-800" },
  { value: "reunion", label: "Reunión", tone: "bg-violet-100 text-violet-800" },
  { value: "propuesta", label: "Propuesta", tone: "bg-orange-100 text-orange-800" },
  { value: "ganado", label: "Ganado", tone: "bg-brand-100 text-brand-800" },
  { value: "descartado", label: "Descartado", tone: "bg-slate-100 text-slate-600" },
] as const;

export type LeadStatus = (typeof LEAD_STATUSES)[number]["value"];

export function leadStatusMeta(value: string) {
  return LEAD_STATUSES.find((s) => s.value === value) ?? LEAD_STATUSES[0];
}

export const isLeadStatus = (v: unknown): v is LeadStatus => LEAD_STATUSES.some((s) => s.value === v);

/** Estado equivalente en el CRM al pasar un lead a contacto. */
export function crmStatusFor(lead: LeadStatus | string) {
  switch (lead) {
    case "contactado":
    case "reunion":
      return "contactado";
    case "propuesta":
      return "propuesta";
    case "ganado":
      return "cliente";
    case "descartado":
      return "perdido";
    default:
      return "nuevo";
  }
}

export const LEAD_PROFILES = ["Constructor", "Promotor", "Reformista", "Otro"] as const;

/** Texto exacto que acepta la persona en el formulario. Se guarda con cada lead como prueba. */
export const CONSENT_TEXT =
  "Acepto que Raquel Rodríguez use estos datos solo para contactarme sobre mi proyecto. Puedo pedir que los borre cuando quiera.";

const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? undefined : v))
    .optional();

/** Lo que manda la web. Los nombres de campo son los del formulario de raquelrodriguez.es. */
export const leadInputSchema = z.object({
  nombre: z.string().trim().min(2, "Falta tu nombre").max(120),
  telefono: z
    .string()
    .trim()
    .max(30)
    .refine((v) => v.replace(/[^\d]/g, "").length >= 9, "El teléfono no parece válido"),
  email: z
    .string()
    .trim()
    .max(160)
    .transform((v) => (v === "" ? undefined : v))
    .pipe(z.email("El email no parece válido").optional())
    .optional(),
  perfil: text(40),
  viviendas: text(300),
  mensaje: text(2000),
  pagina: text(300),
  utm_source: text(100),
  utm_medium: text(100),
  utm_campaign: text(150),
  consentimiento: z.union([z.literal(true), z.literal("true"), z.literal("on"), z.literal("1")], {
    error: "Hace falta tu permiso para contactarte",
  }),
  // Campo trampa: las personas no lo ven; si viene relleno es un robot.
  web: z.string().max(300).optional(),
});

export type LeadInput = z.infer<typeof leadInputSchema>;

export function normalizeProfile(v: string | undefined) {
  if (!v) return null;
  const found = LEAD_PROFILES.find((p) => p.toLowerCase() === v.toLowerCase());
  return found ?? "Otro";
}

/** Orígenes que pueden enviar leads. Se amplía con LEADS_ALLOWED_ORIGINS (separados por comas). */
export function allowedOrigins() {
  const base = ["https://raquelrodriguez.es", "https://www.raquelrodriguez.es"];
  const extra = (process.env.LEADS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);
  return new Set([...base, ...extra]);
}

/** Huella del IP (no se guarda el IP en claro). */
export async function hashIp(ip: string | null) {
  if (!ip) return null;
  const secret = process.env.SESSION_SECRET || "dev-secret-cambia-esto";
  const data = new TextEncoder().encode(`${secret}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Buffer.from(digest).toString("hex").slice(0, 32);
}

// Límite sencillo en memoria: 5 envíos cada 10 minutos por IP. Suficiente para un solo servidor.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

export function rateLimited(key: string | null, now = Date.now()) {
  if (!key) return false;
  const recent = (hits.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (v.every((t) => now - t >= WINDOW_MS)) hits.delete(k);
  }
  return recent.length > MAX_PER_WINDOW;
}

/** Enlace de WhatsApp a partir de un teléfono español o internacional. */
export function whatsappLink(phone: string) {
  let digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) digits = digits.slice(1);
  else if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.length === 9) digits = `34${digits}`;
  return `https://wa.me/${digits}`;
}

export function timeAgo(d: Date, now = new Date()) {
  const s = Math.max(0, Math.round((now.getTime() - new Date(d).getTime()) / 1000));
  if (s < 60) return "ahora mismo";
  const m = Math.round(s / 60);
  if (m < 60) return `hace ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `hace ${h} h`;
  const days = Math.round(h / 24);
  if (days < 30) return `hace ${days} día${days > 1 ? "s" : ""}`;
  return new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(new Date(d));
}
