const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });
const num = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 });
const dateFmt = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short", year: "numeric" });
const monthFmt = new Intl.DateTimeFormat("es-ES", { month: "short" });

export const money = (n: number) => eur.format(n || 0);
export const number = (n: number) => num.format(n || 0);
export const date = (d: Date | string | null | undefined) => (d ? dateFmt.format(new Date(d)) : "—");
export const monthShort = (m: number) => monthFmt.format(new Date(2026, m, 1)).replace(".", "");

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Trimestre fiscal (1-4) de una fecha. */
export const quarterOf = (d: Date) => Math.floor(d.getMonth() / 3) + 1;

/** Rango [inicio, fin) de un trimestre. */
export function quarterRange(year: number, quarter: number) {
  const start = new Date(year, (quarter - 1) * 3, 1);
  const end = new Date(year, quarter * 3, 1);
  return { start, end };
}

export function currentQuarter(now = new Date()) {
  return { year: now.getFullYear(), quarter: quarterOf(now) };
}

/** Para inputs type="date" (YYYY-MM-DD) en hora local. */
export function toDateInput(d: Date | null | undefined) {
  if (!d) return "";
  const x = new Date(d);
  const m = String(x.getMonth() + 1).padStart(2, "0");
  const day = String(x.getDate()).padStart(2, "0");
  return `${x.getFullYear()}-${m}-${day}`;
}

export function parseDateInput(v: FormDataEntryValue | string | null | undefined) {
  if (!v || typeof v !== "string") return null;
  const [y, m, d] = v.split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 12);
}

export function parseAmount(v: FormDataEntryValue | string | null | undefined) {
  if (v == null || typeof v !== "string" || v.trim() === "") return 0;
  // admite "1.234,56" y "1234.56"
  const s = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v;
  const n = Number(s);
  return Number.isFinite(n) ? round2(n) : 0;
}

export const currentPeriod = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

export function periodLabel(period: string) {
  const [y, m] = period.split("-").map(Number);
  return new Intl.DateTimeFormat("es-ES", { month: "long", year: "numeric" }).format(new Date(y, m - 1, 1));
}
