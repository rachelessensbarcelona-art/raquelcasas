import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Briefcase, Camera, Plus } from "lucide-react";
import { CardTitle, EmptyState } from "@/components/display";
import { IncomeChart } from "@/components/income-chart";
import { InvoiceTable } from "@/components/invoice-table";
import { KpiProgress } from "@/components/kpis";
import { TaskList } from "@/components/tasks";
import { CONTACT_STATUSES } from "@/lib/constants";
import { db } from "@/lib/db";
import { currentPeriod, currentQuarter, money, monthShort } from "@/lib/format";
import { modelo130Estimate, monthlySeries, quarterTotals } from "@/lib/queries";

export default async function DashboardPage() {
  await connection();
  const { year, quarter } = currentQuarter();
  const [t, m130, series, invoices, tasks, byStatus, businesses, kpis, pending, newLeads] = await Promise.all([
    quarterTotals(year, quarter),
    modelo130Estimate(year, quarter),
    monthlySeries(6),
    db.invoice.findMany({ include: { business: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.task.findMany({
      where: { done: false },
      include: { business: true },
      orderBy: [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
      take: 6,
    }),
    db.contact.groupBy({ by: ["status"], _count: true }),
    db.business.findMany({ orderBy: { createdAt: "asc" }, include: { _count: { select: { contacts: true } } } }),
    db.kpi.findMany({ where: { period: currentPeriod() }, include: { business: true }, take: 4 }),
    db.invoice.count({ where: { status: { not: "revisada" } } }),
    db.lead.count({ where: { status: "nuevo" } }),
  ]);
  const chartData = series.map((s) => ({ label: monthShort(s.month), ingresos: s.ingresos, gastos: s.gastos }));
  const totalContacts = byStatus.reduce((s, x) => s + x._count, 0);
  const hour = new Date().getHours();
  const greeting = hour < 14 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-medium tracking-tight sm:text-4xl">
          {greeting}, <span className="font-bold">Raquel</span>
        </h1>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white px-4 py-2 text-sm font-medium">
            T{quarter} {year}
          </span>
          <Link href="/negocios" className="btn-secondary">
            <Plus className="size-4" /> Empresa
          </Link>
        </div>
      </div>

      {newLeads > 0 && (
        <Link href="/leads?estado=nuevo" className="mb-4 block rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 hover:bg-brand-100">
          Tienes <b>{newLeads}</b> lead{newLeads > 1 ? "s" : ""} nuevo{newLeads > 1 ? "s" : ""} de la web sin atender →
        </Link>
      )}

      {pending > 0 && (
        <Link href="/facturas?estado=pendiente" className="mb-4 block rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800 hover:bg-amber-100">
          Tienes <b>{pending}</b> factura{pending > 1 ? "s" : ""} pendiente{pending > 1 ? "s" : ""} de revisar →
        </Link>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Beneficio */}
        <div className="card flex flex-col lg:col-span-3">
          <CardTitle title="Beneficio del trimestre" subtitle="Ingresos − gastos (base)" />
          <div className="flex flex-1 flex-col justify-between rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 p-5 text-white">
            <p className="text-xs font-semibold tracking-widest text-white/70">T{quarter} · {year}</p>
            <p className="my-4 text-3xl font-bold tracking-tight">{money(t.beneficio)}</p>
            <div className="flex flex-wrap justify-between gap-x-3 text-xs text-white/80">
              <span>↑ {money(t.ingresosBase)}</span>
              <span>↓ {money(t.gastosBase)}</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-muted">Facturas este trimestre</p>
              <p className="text-xl font-bold">{t.count}</p>
            </div>
            <Link href="/facturas/subir" className="btn-primary py-1.5">
              <Camera className="size-4" /> Subir
            </Link>
          </div>
        </div>

        {/* Gráfico */}
        <div className="card min-w-0 lg:col-span-6">
          <CardTitle
            title="Ingresos y gastos"
            subtitle="Últimos 6 meses · base imponible"
            action={<Link href="/facturas" className="icon-btn" aria-label="Ver facturas"><ArrowUpRight className="size-4" /></Link>}
          />
          <IncomeChart data={chartData} />
        </div>

        {/* Impuestos */}
        <div className="flex flex-col gap-4 lg:col-span-3">
          <div className="card">
            <CardTitle
              title="IVA estimado (303)"
              subtitle={t.ivaResultado >= 0 ? "A ingresar este trimestre" : "A compensar"}
              action={<Link href="/gestora" className="icon-btn" aria-label="Gestora"><ArrowUpRight className="size-4" /></Link>}
            />
            <p className="text-3xl font-bold tracking-tight">{money(Math.abs(t.ivaResultado))}</p>
            <p className="mt-1 text-xs text-muted">
              Repercutido {money(t.ingresosIva)} · Soportado {money(t.gastosIva)}
            </p>
          </div>
          <div className="card">
            <CardTitle title="IRPF estimado (130)" subtitle="Pago fraccionado" />
            <p className="text-3xl font-bold tracking-tight">{money(m130)}</p>
            <Link href="/gestora" className="btn-primary mt-3 w-full py-1.5">Preparar paquete gestora</Link>
          </div>
        </div>

        {/* Últimas facturas */}
        <div className="card lg:col-span-8">
          <CardTitle
            title="Últimas facturas"
            subtitle="Gastos e ingresos recientes"
            action={<Link href="/facturas" className="icon-btn" aria-label="Ver todas"><ArrowUpRight className="size-4" /></Link>}
          />
          <InvoiceTable invoices={invoices} />
        </div>

        {/* CRM */}
        <div className="card lg:col-span-4">
          <CardTitle
            title="CRM"
            subtitle={`${totalContacts} contactos en total`}
            action={<Link href="/crm" className="icon-btn" aria-label="CRM"><ArrowUpRight className="size-4" /></Link>}
          />
          <div className="space-y-2.5">
            {CONTACT_STATUSES.map((s) => {
              const n = byStatus.find((x) => x.status === s.value)?._count ?? 0;
              const pct = totalContacts ? (n / totalContacts) * 100 : 0;
              return (
                <Link key={s.value} href={`/crm?estado=${s.value}`} className="block">
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium">{s.label}</span>
                    <span className="text-muted">{n}</span>
                  </div>
                  <div className="h-2 rounded-full bg-canvas">
                    <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* Tareas */}
        <div className="card lg:col-span-5">
          <CardTitle
            title="Próximas tareas"
            action={<Link href="/tareas" className="icon-btn" aria-label="Tareas"><ArrowUpRight className="size-4" /></Link>}
          />
          {tasks.length === 0 ? <p className="py-6 text-center text-sm text-muted">¡Todo al día!</p> : <TaskList tasks={tasks} />}
        </div>

        {/* Negocios + objetivos */}
        <div className="card lg:col-span-7">
          <CardTitle
            title="Mis empresas"
            action={<Link href="/negocios" className="icon-btn" aria-label="Negocios"><ArrowUpRight className="size-4" /></Link>}
          />
          {businesses.length === 0 ? (
            <EmptyState icon={<Briefcase className="size-5" />} title="Crea tu primera empresa">
              <Link href="/negocios" className="btn-primary mt-2">Empezar</Link>
            </EmptyState>
          ) : (
            <div className="flex flex-wrap gap-2">
              {businesses.map((b) => (
                <Link key={b.id} href={`/negocios/${b.id}`} className="flex items-center gap-2 rounded-full border border-line py-1 pl-1 pr-3 text-sm hover:bg-canvas">
                  <span className="flex size-7 items-center justify-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: b.color }}>
                    {b.name[0]?.toUpperCase()}
                  </span>
                  <span className="font-medium">{b.name}</span>
                  <span className="text-xs text-muted">{b._count.contacts}</span>
                </Link>
              ))}
            </div>
          )}
          {kpis.length > 0 && (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {kpis.map((k) => (
                <div key={k.id}>
                  <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{k.business.name}</p>
                  <KpiProgress kpi={k} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
