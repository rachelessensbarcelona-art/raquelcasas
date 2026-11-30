import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Database, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { BusinessForm } from "@/components/business-form";
import { CardTitle, EmptyState, PageHeader, Stat } from "@/components/display";
import { InvoiceTable } from "@/components/invoice-table";
import { KpiForm, KpiProgress } from "@/components/kpis";
import { TaskForm, TaskList } from "@/components/tasks";
import { ConfirmButton, Modal } from "@/components/ui";
import { CONTACT_STATUSES } from "@/lib/constants";
import { db } from "@/lib/db";
import { currentPeriod, currentQuarter, money, periodLabel } from "@/lib/format";
import { quarterTotals } from "@/lib/queries";
import { deleteBusiness, updateBusiness } from "../actions";

export default async function NegocioPage({ params }: PageProps<"/negocios/[id]">) {
  await connection();
  const { id } = await params;
  const business = await db.business.findUnique({
    where: { id },
    include: {
      contactLists: { include: { _count: { select: { contacts: true } } }, orderBy: { createdAt: "desc" } },
      tasks: { orderBy: [{ done: "asc" }, { dueDate: "asc" }], take: 15 },
      kpis: { orderBy: [{ period: "desc" }, { createdAt: "asc" }] },
      invoices: { orderBy: { date: "desc" }, take: 6, include: { business: true } },
    },
  });
  if (!business) notFound();

  const { year, quarter } = currentQuarter();
  const [t, byStatus] = await Promise.all([
    quarterTotals(year, quarter, id),
    db.contact.groupBy({ by: ["status"], where: { businessId: id }, _count: true }),
  ]);
  const period = currentPeriod();
  const kpisNow = business.kpis.filter((k) => k.period === period);
  const kpisPast = business.kpis.filter((k) => k.period !== period);
  const countFor = (s: string) => byStatus.find((x) => x.status === s)?._count ?? 0;

  return (
    <>
      <Link href="/negocios" className="btn-ghost -ml-3 mb-2">
        <ArrowLeft className="size-4" /> Negocios
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <span className="size-4 rounded-full" style={{ backgroundColor: business.color }} />
            {business.name}
          </span>
        }
        subtitle={business.description}
        actions={
          <>
            <Modal title="Editar empresa" triggerClassName="btn-secondary" trigger={<><Pencil className="size-4" /> Editar</>}>
              <BusinessForm action={updateBusiness.bind(null, id)} defaults={business} />
            </Modal>
            <form action={deleteBusiness.bind(null, id)}>
              <ConfirmButton message={`¿Borrar "${business.name}"? Se borrarán sus tareas y objetivos; las facturas y contactos quedarán sin negocio.`}>
                <Trash2 className="size-4" /> Borrar
              </ConfirmButton>
            </form>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card bg-gradient-to-br from-brand-600 to-brand-800 text-white">
          <p className="text-sm text-white/80">Beneficio T{quarter} {year}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight">{money(t.beneficio)}</p>
          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-white/70">Ingresos</p>
              <p className="font-semibold">{money(t.ingresosBase)}</p>
            </div>
            <div>
              <p className="text-white/70">Gastos</p>
              <p className="font-semibold">{money(t.gastosBase)}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <CardTitle title="Clientes y leads" subtitle="Por estado" action={<Link href={`/crm?negocio=${id}`} className="btn-ghost py-1 text-xs">Ver CRM</Link>} />
          <div className="grid grid-cols-3 gap-3">
            {CONTACT_STATUSES.map((s) => (
              <Stat key={s.value} label={s.label} value={countFor(s.value)} />
            ))}
          </div>
        </div>

        <div className="card">
          <CardTitle
            title="Bases de datos"
            subtitle="CRMs vinculados"
            action={<Link href={`/crm/importar?negocio=${id}`} className="btn-ghost py-1 text-xs"><Plus className="size-3.5" /> Importar</Link>}
          />
          {business.contactLists.length === 0 ? (
            <p className="text-sm text-muted">Sin bases de datos todavía.</p>
          ) : (
            <ul className="space-y-2">
              {business.contactLists.map((l) => (
                <li key={l.id}>
                  <Link href={`/crm?lista=${l.id}`} className="flex items-center gap-2 rounded-xl p-2 text-sm hover:bg-canvas">
                    <Database className="size-4 text-brand-600" />
                    <span className="flex-1 truncate font-medium">{l.name}</span>
                    <span className="text-xs text-muted">{l._count.contacts}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card lg:col-span-2">
          <CardTitle
            title="Objetivos (KPIs)"
            subtitle={periodLabel(period)}
            action={
              <Modal title="Nuevo objetivo" triggerClassName="btn-secondary py-1 text-xs" trigger={<><Plus className="size-3.5" /> Objetivo</>}>
                <KpiForm businessId={id} />
              </Modal>
            }
          />
          {kpisNow.length === 0 ? (
            <EmptyState icon={<Target className="size-5" />} title="Sin objetivos este mes">
              Define metas como ventas, nuevos clientes o publicaciones y ve su progreso.
            </EmptyState>
          ) : (
            <div className="space-y-5">
              {kpisNow.map((k) => (
                <KpiProgress key={k.id} kpi={k} editable />
              ))}
            </div>
          )}
          {kpisPast.length > 0 && (
            <details className="mt-5">
              <summary className="cursor-pointer text-xs font-semibold text-muted">Meses anteriores ({kpisPast.length})</summary>
              <div className="mt-3 space-y-4">
                {kpisPast.map((k) => (
                  <div key={k.id}>
                    <p className="mb-1 text-[11px] uppercase tracking-wide text-muted">{periodLabel(k.period)}</p>
                    <KpiProgress kpi={k} />
                  </div>
                ))}
              </div>
            </details>
          )}
        </div>

        <div className="card">
          <CardTitle title="Tareas" subtitle={`${business.tasks.filter((x) => !x.done).length} pendientes`} />
          <TaskForm businessId={id} />
          <div className="mt-3">
            {business.tasks.length === 0 ? <p className="text-sm text-muted">Sin tareas.</p> : <TaskList tasks={business.tasks} showBusiness={false} />}
          </div>
        </div>

        <div className="card lg:col-span-3">
          <CardTitle title="Últimas facturas" action={<Link href={`/facturas?negocio=${id}`} className="btn-ghost py-1 text-xs">Ver todas</Link>} />
          <InvoiceTable invoices={business.invoices} compact />
        </div>
      </div>
    </>
  );
}
