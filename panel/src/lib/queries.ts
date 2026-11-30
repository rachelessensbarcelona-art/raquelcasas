import { db } from "./db";
import { quarterRange, round2 } from "./format";

export type Totals = {
  ingresosBase: number;
  ingresosIva: number;
  ingresosIrpf: number;
  ingresosTotal: number;
  gastosBase: number;
  gastosIva: number;
  gastosTotal: number;
  beneficio: number;
  ivaResultado: number;
  count: number;
  pendientes: number;
};

/** Totales fiscales de las facturas entre dos fechas (opcionalmente de un negocio). */
export async function invoiceTotals(start: Date, end: Date, businessId?: string): Promise<Totals> {
  const invoices = await db.invoice.findMany({
    where: { date: { gte: start, lt: end }, ...(businessId ? { businessId } : {}) },
    select: { type: true, base: true, ivaAmount: true, irpfAmount: true, total: true, status: true },
  });
  const t = invoices.reduce(
    (acc, i) => {
      if (i.type === "ingreso") {
        acc.ingresosBase += i.base;
        acc.ingresosIva += i.ivaAmount;
        acc.ingresosIrpf += i.irpfAmount;
        acc.ingresosTotal += i.total;
      } else {
        acc.gastosBase += i.base;
        acc.gastosIva += i.ivaAmount;
        acc.gastosTotal += i.total;
      }
      if (i.status !== "revisada") acc.pendientes += 1;
      return acc;
    },
    { ingresosBase: 0, ingresosIva: 0, ingresosIrpf: 0, ingresosTotal: 0, gastosBase: 0, gastosIva: 0, gastosTotal: 0, pendientes: 0 },
  );
  const r = Object.fromEntries(Object.entries(t).map(([k, v]) => [k, round2(v)])) as typeof t;
  return {
    ...r,
    beneficio: round2(r.ingresosBase - r.gastosBase),
    ivaResultado: round2(r.ingresosIva - r.gastosIva),
    count: invoices.length,
  };
}

export const quarterTotals = (year: number, quarter: number, businessId?: string) => {
  const { start, end } = quarterRange(year, quarter);
  return invoiceTotals(start, end, businessId);
};

/**
 * Estimación del modelo 130: 20 % del rendimiento acumulado del año hasta el trimestre,
 * menos retenciones acumuladas y pagos de trimestres anteriores. Es orientativa.
 */
export async function modelo130Estimate(year: number, quarter: number) {
  let paid = 0;
  let result = 0;
  for (let q = 1; q <= quarter; q++) {
    const acc = await invoiceTotals(new Date(year, 0, 1), quarterRange(year, q).end);
    const due = Math.max(0, 0.2 * (acc.ingresosBase - acc.gastosBase) - acc.ingresosIrpf - paid);
    if (q === quarter) result = due;
    paid += due;
  }
  return round2(result);
}

/** Ingresos y gastos (base imponible) de los últimos `months` meses. */
export async function monthlySeries(months = 6, businessId?: string) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);
  const invoices = await db.invoice.findMany({
    where: { date: { gte: start }, ...(businessId ? { businessId } : {}) },
    select: { type: true, base: true, date: true },
  });
  const series = Array.from({ length: months }, (_, i) => {
    const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
    return { year: d.getFullYear(), month: d.getMonth(), ingresos: 0, gastos: 0 };
  });
  for (const inv of invoices) {
    if (!inv.date) continue;
    const s = series.find((x) => x.year === inv.date!.getFullYear() && x.month === inv.date!.getMonth());
    if (!s) continue;
    if (inv.type === "ingreso") s.ingresos += inv.base;
    else s.gastos += inv.base;
  }
  return series.map((s) => ({ ...s, ingresos: round2(s.ingresos), gastos: round2(s.gastos) }));
}

export const listBusinesses = () => db.business.findMany({ orderBy: { createdAt: "asc" } });
