import Link from "next/link";
import { connection } from "next/server";
import { Camera, FilePlus2 } from "lucide-react";
import { PageHeader, Stat } from "@/components/display";
import { InvoiceTable } from "@/components/invoice-table";
import { db } from "@/lib/db";
import { currentQuarter, money, quarterRange } from "@/lib/format";
import { listBusinesses } from "@/lib/queries";
import type { Prisma } from "@prisma/client";
import { createManualInvoice } from "./actions";

/** Últimos 8 trimestres como "2026-T4". */
function quarterOptions() {
  const { year, quarter } = currentQuarter();
  return Array.from({ length: 8 }, (_, i) => {
    const idx = year * 4 + (quarter - 1) - i;
    const y = Math.floor(idx / 4);
    const q = (idx % 4) + 1;
    return { value: `${y}-T${q}`, label: `T${q} ${y}`, year: y, quarter: q };
  });
}

export default async function FacturasPage({ searchParams }: PageProps<"/facturas">) {
  await connection();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const tipo = get("tipo");
  const negocio = get("negocio");
  const estado = get("estado");
  const quarters = quarterOptions();
  const periodo = get("periodo") || (estado ? "todo" : quarters[0].value);
  const q = quarters.find((x) => x.value === periodo);
  const range = q ? quarterRange(q.year, q.quarter) : null;

  const where: Prisma.InvoiceWhereInput = {
    ...(tipo ? { type: tipo } : {}),
    ...(negocio ? { businessId: negocio } : {}),
    ...(estado === "pendiente" ? { status: { not: "revisada" } } : estado === "revisada" ? { status: "revisada" } : {}),
    ...(range ? { date: { gte: range.start, lt: range.end } } : {}),
  };

  const [businesses, invoices, pendingCount] = await Promise.all([
    listBusinesses(),
    db.invoice.findMany({ where, include: { business: true }, orderBy: [{ date: "desc" }, { createdAt: "desc" }] }),
    db.invoice.count({ where: { status: { not: "revisada" } } }),
  ]);
  const sum = (type: string, key: "base" | "total") =>
    invoices.filter((i) => i.type === type).reduce((s, i) => s + i[key], 0);

  return (
    <>
      <PageHeader
        title="Facturas"
        subtitle="Gastos e ingresos de todas tus empresas"
        actions={
          <>
            <form action={createManualInvoice}>
              <input type="hidden" name="type" value="ingreso" />
              <button className="btn-secondary">
                <FilePlus2 className="size-4" /> Registrar ingreso a mano
              </button>
            </form>
            <Link href="/facturas/subir" className="btn-primary">
              <Camera className="size-4" /> Subir facturas
            </Link>
          </>
        }
      />

      {get("revisadas") && (
        <p className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">✓ No quedan facturas pendientes de revisar.</p>
      )}
      {pendingCount > 0 && estado !== "pendiente" && (
        <Link href="/facturas?estado=pendiente" className="mb-4 block rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 hover:bg-amber-100">
          Tienes <b>{pendingCount}</b> factura{pendingCount > 1 ? "s" : ""} pendiente{pendingCount > 1 ? "s" : ""} de revisar → revisar ahora
        </Link>
      )}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="card p-4"><Stat label="Ingresos (base)" value={money(sum("ingreso", "base"))} /></div>
        <div className="card p-4"><Stat label="Gastos (base)" value={money(sum("gasto", "base"))} /></div>
        <div className="card p-4"><Stat label="Facturas" value={invoices.length} /></div>
        <div className="card p-4"><Stat label="Pendientes de revisar" value={invoices.filter((i) => i.status !== "revisada").length} /></div>
      </div>

      <div className="card">
        <form action="/facturas" className="mb-4 grid grid-cols-2 gap-2 sm:flex">
          <select name="periodo" defaultValue={periodo} className="input sm:w-36">
            {quarters.map((x) => (
              <option key={x.value} value={x.value}>{x.label}</option>
            ))}
            <option value="todo">Todo</option>
          </select>
          <select name="tipo" defaultValue={tipo} className="input sm:w-36">
            <option value="">Gastos e ingresos</option>
            <option value="gasto">Solo gastos</option>
            <option value="ingreso">Solo ingresos</option>
          </select>
          <select name="negocio" defaultValue={negocio} className="input sm:w-44">
            <option value="">Todas las empresas</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
          <select name="estado" defaultValue={estado} className="input sm:w-40">
            <option value="">Cualquier estado</option>
            <option value="pendiente">Pendientes</option>
            <option value="revisada">Revisadas</option>
          </select>
          <button className="btn-secondary col-span-2 sm:col-span-1">Filtrar</button>
        </form>
        <InvoiceTable invoices={invoices} />
      </div>
    </>
  );
}
