import Link from "next/link";
import { connection } from "next/server";
import { FileSpreadsheet, FileText, Info } from "lucide-react";
import { CardTitle, PageHeader } from "@/components/display";
import { InvoiceTable } from "@/components/invoice-table";
import { currentQuarter, money } from "@/lib/format";
import { loadPackage } from "@/lib/gestora";
import { listBusinesses } from "@/lib/queries";

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0 ${strong ? "font-bold" : ""}`}>
      <span className={strong ? "" : "text-muted"}>{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

export default async function GestoraPage({ searchParams }: PageProps<"/gestora">) {
  await connection();
  const sp = await searchParams;
  const cur = currentQuarter();
  const year = Number(sp.anio) || cur.year;
  const quarter = Math.min(4, Math.max(1, Number(sp.t) || cur.quarter));
  const negocio = typeof sp.negocio === "string" ? sp.negocio : "";

  const [businesses, pkg] = await Promise.all([listBusinesses(), loadPackage(year, quarter, negocio || undefined)]);
  const t = pkg.totals;
  const qs = new URLSearchParams({ anio: String(year), t: String(quarter), ...(negocio ? { negocio } : {}) });
  const years = Array.from({ length: 4 }, (_, i) => cur.year - i);
  const all = [...pkg.gastos, ...pkg.ingresos];

  return (
    <>
      <PageHeader title="Paquete para la gestora" subtitle="Todas las facturas del trimestre en un único PDF, más un Excel resumen." />

      <form action="/gestora" className="card mb-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <div>
          <label className="label">Año</label>
          <select name="anio" defaultValue={year} className="input sm:w-28">
            {years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Trimestre</label>
          <select name="t" defaultValue={quarter} className="input sm:w-44">
            <option value="1">1T (ene – mar)</option>
            <option value="2">2T (abr – jun)</option>
            <option value="3">3T (jul – sep)</option>
            <option value="4">4T (oct – dic)</option>
          </select>
        </div>
        <div>
          <label className="label">Empresa</label>
          <select name="negocio" defaultValue={negocio} className="input sm:w-48">
            <option value="">Todos (declaración conjunta)</option>
            {businesses.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>
        <button className="btn-secondary">Ver</button>
      </form>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card bg-gradient-to-br from-brand-600 to-brand-800 text-white">
          <p className="text-sm text-white/80">{quarter}º trimestre {year}</p>
          <p className="mt-2 text-3xl font-bold">{all.length} documentos</p>
          <p className="text-sm text-white/80">{pkg.gastos.length} gastos · {pkg.ingresos.length} ingresos</p>
          <div className="mt-6 grid gap-2">
            <a href={`/api/gestora/pdf?${qs}`} className="btn bg-white text-brand-800 hover:bg-brand-50">
              <FileText className="size-4" /> Descargar PDF con todas las facturas
            </a>
            <a href={`/api/gestora/excel?${qs}`} className="btn border border-white/40 text-white hover:bg-white/10">
              <FileSpreadsheet className="size-4" /> Descargar Excel resumen
            </a>
          </div>
        </div>

        <div className="card">
          <CardTitle title="IVA · modelo 303" subtitle="Estimación" />
          <Row label="IVA repercutido (ingresos)" value={money(t.ingresosIva)} />
          <Row label="IVA soportado (gastos)" value={money(t.gastosIva)} />
          <Row label={t.ivaResultado >= 0 ? "A ingresar" : "A compensar"} value={money(Math.abs(t.ivaResultado))} strong />
        </div>

        <div className="card">
          <CardTitle title="IRPF · modelo 130" subtitle={negocio ? "Solo disponible para todas las empresas" : "Estimación"} />
          <Row label="Ingresos (base)" value={money(t.ingresosBase)} />
          <Row label="Gastos (base)" value={money(t.gastosBase)} />
          <Row label="Retenciones soportadas" value={money(t.ingresosIrpf)} />
          {pkg.m130 != null && <Row label="Pago fraccionado estimado" value={money(pkg.m130)} strong />}
        </div>
      </div>

      {t.pendientes > 0 && (
        <Link href="/facturas?estado=pendiente" className="mt-4 flex items-center gap-2 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 hover:bg-amber-100">
          <Info className="size-4" /> {t.pendientes} factura(s) de este trimestre aún no están revisadas. Revísalas antes de enviar el paquete.
        </Link>
      )}

      <div className="card mt-4">
        <CardTitle title="Documentos incluidos" subtitle="Cálculos orientativos; tu gestora debe validarlos." />
        <InvoiceTable invoices={all} />
      </div>
    </>
  );
}
