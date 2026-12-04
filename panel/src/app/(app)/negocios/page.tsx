import Link from "next/link";
import { connection } from "next/server";
import { Briefcase, Plus } from "lucide-react";
import { BusinessForm } from "@/components/business-form";
import { EmptyState, PageHeader } from "@/components/display";
import { Modal } from "@/components/ui";
import { db } from "@/lib/db";
import { currentQuarter, money } from "@/lib/format";
import { quarterTotals } from "@/lib/queries";
import { createBusiness } from "./actions";

export default async function NegociosPage() {
  await connection();
  const { year, quarter } = currentQuarter();
  const businesses = await db.business.findMany({
    orderBy: { createdAt: "asc" },
    include: { _count: { select: { contacts: true, contactLists: true, tasks: { where: { done: false } } } } },
  });
  const totals = await Promise.all(businesses.map((b) => quarterTotals(year, quarter, b.id)));

  return (
    <>
      <PageHeader
        title="Mis empresas"
        subtitle={`Resumen del trimestre T${quarter} ${year}`}
        actions={
          <Modal title="Nueva empresa" trigger={<><Plus className="size-4" /> Nueva empresa</>}>
            <BusinessForm action={createBusiness} />
          </Modal>
        }
      />
      {businesses.length === 0 ? (
        <div className="card">
          <EmptyState icon={<Briefcase className="size-5" />} title="Aún no hay empresas">
            Crea tu primera empresa para vincular sus bases de datos, facturas, tareas y objetivos.
          </EmptyState>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {businesses.map((b, i) => {
            const t = totals[i];
            return (
              <Link key={b.id} href={`/negocios/${b.id}`} className="card group flex flex-col gap-4 transition hover:shadow-md">
                <div className="flex items-start gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-lg font-bold text-white" style={{ backgroundColor: b.color }}>
                    {b.name[0]?.toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-bold group-hover:underline">{b.name}</p>
                    <p className="line-clamp-2 text-xs text-muted">{b.description || "Sin descripción"}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-2xl bg-canvas p-3 text-center">
                  <div>
                    <p className="text-[11px] text-muted">Ingresos</p>
                    <p className="text-sm font-bold">{money(t.ingresosBase)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Gastos</p>
                    <p className="text-sm font-bold">{money(t.gastosBase)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted">Beneficio</p>
                    <p className={`text-sm font-bold ${t.beneficio < 0 ? "text-rose-600" : "text-brand-600"}`}>{money(t.beneficio)}</p>
                  </div>
                </div>
                <div className="flex gap-4 text-xs text-muted">
                  <span><b className="text-ink">{b._count.contacts}</b> contactos</span>
                  <span><b className="text-ink">{b._count.contactLists}</b> bases de datos</span>
                  <span><b className="text-ink">{b._count.tasks}</b> tareas</span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
