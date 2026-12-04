import Link from "next/link";
import { connection } from "next/server";
import { ArrowUpRight, Globe, Inbox, MessageCircle, Phone, Search } from "lucide-react";
import { CardTitle, EmptyState, Initials, PageHeader } from "@/components/display";
import { AutoSubmitSelect } from "@/components/ui";
import { db } from "@/lib/db";
import { LEAD_STATUSES, leadStatusMeta, timeAgo, whatsappLink } from "@/lib/leads";
import type { Prisma } from "@prisma/client";
import { updateLeadStatus } from "./actions";

const PAGE_SIZE = 40;

export default async function LeadsPage({ searchParams }: PageProps<"/leads">) {
  await connection();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = get("q");
  const estado = get("estado");
  const perfil = get("perfil");
  const page = Math.max(1, Number(get("pagina")) || 1);

  const base: Prisma.LeadWhereInput = {
    ...(perfil ? { profile: perfil } : {}),
    ...(q ? { OR: [{ name: { contains: q } }, { phone: { contains: q } }, { email: { contains: q } }, { project: { contains: q } }] } : {}),
  };
  const where = { ...base, ...(estado ? { status: estado } : {}) };

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [leads, total, byStatus, thisWeek, byProfile] = await Promise.all([
    db.lead.findMany({ where, include: { business: true }, orderBy: { createdAt: "desc" }, take: PAGE_SIZE, skip: (page - 1) * PAGE_SIZE }),
    db.lead.count({ where }),
    db.lead.groupBy({ by: ["status"], where: base, _count: true }),
    db.lead.count({ where: { createdAt: { gte: weekAgo } } }),
    db.lead.groupBy({ by: ["profile"], _count: true }),
  ]);
  const totalBase = byStatus.reduce((s, x) => s + x._count, 0);
  const won = byStatus.find((x) => x.status === "ganado")?._count ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const now = new Date();

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ q, estado, perfil, ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/leads${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHeader
        title="Leads de la web"
        subtitle="Constructores, promotores y reformistas que piden hablar contigo desde raquelrodriguez.es"
        actions={
          <a href="https://raquelrodriguez.es/#contacto" target="_blank" rel="noreferrer" className="btn-secondary">
            <Globe className="size-4" /> Ver formulario <ArrowUpRight className="size-3.5" />
          </a>
        }
      />

      {/* Resumen */}
      <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs text-muted">Esta semana</p>
          <p className="text-2xl font-bold">{thisWeek}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Sin atender</p>
          <p className="text-2xl font-bold text-amber-700">{byStatus.find((x) => x.status === "nuevo")?._count ?? 0}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Ganados</p>
          <p className="text-2xl font-bold text-brand-700">{won}</p>
        </div>
        <div className="card p-4">
          <p className="text-xs text-muted">Conversión</p>
          <p className="text-2xl font-bold">{totalBase ? Math.round((won / totalBase) * 100) : 0} %</p>
        </div>
      </div>

      {/* Embudo por estado */}
      <div className="mb-4 flex gap-2 overflow-x-auto pb-1">
        <Link href={href({ estado: "", pagina: "" })} className={`chip shrink-0 px-3 py-1.5 ${!estado ? "bg-ink text-white" : "bg-white text-ink"}`}>
          Todos · {totalBase}
        </Link>
        {LEAD_STATUSES.map((s) => (
          <Link
            key={s.value}
            href={href({ estado: s.value, pagina: "" })}
            className={`chip shrink-0 px-3 py-1.5 ${estado === s.value ? "bg-ink text-white" : s.tone}`}
          >
            {s.label} · {byStatus.find((x) => x.status === s.value)?._count ?? 0}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_300px]">
        <div className="card min-w-0">
          <form className="mb-4 flex flex-col gap-2 sm:flex-row" action="/leads">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 size-4 text-muted" />
              <input name="q" defaultValue={q} placeholder="Buscar nombre, teléfono, proyecto…" className="input pl-9" />
            </div>
            <select name="perfil" defaultValue={perfil} className="input sm:w-44">
              <option value="">Todos los perfiles</option>
              {["Constructor", "Promotor", "Reformista", "Otro"].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            {estado && <input type="hidden" name="estado" value={estado} />}
            <button className="btn-secondary">Filtrar</button>
          </form>

          {leads.length === 0 ? (
            <EmptyState icon={<Inbox className="size-5" />} title={totalBase ? "Ningún lead con estos filtros" : "Todavía no ha llegado ningún lead"}>
              Cuando alguien rellene el formulario de raquelrodriguez.es aparecerá aquí al momento, con una tarea para llamarle.
            </EmptyState>
          ) : (
            <ul className="divide-y divide-line">
              {leads.map((l) => {
                const meta = leadStatusMeta(l.status);
                const unseen = !l.seenAt;
                return (
                  <li key={l.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
                    <Link href={`/leads/${l.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="relative">
                        <Initials name={l.name} color={l.business?.color} />
                        {unseen && <span className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full border-2 border-white bg-amber-500" aria-label="Sin abrir" />}
                      </span>
                      <span className="min-w-0">
                        <span className={`block truncate ${unseen ? "font-bold" : "font-semibold"}`}>{l.name}</span>
                        <span className="block truncate text-xs text-muted">
                          {[l.profile, l.project].filter(Boolean).join(" · ") || "Sin datos del proyecto"}
                        </span>
                      </span>
                    </Link>
                    <div className="flex items-center gap-2 sm:justify-end">
                      <span className="w-24 shrink-0 text-xs text-muted">{timeAgo(l.createdAt, now)}</span>
                      <a href={`tel:${l.phone}`} className="icon-btn" aria-label={`Llamar a ${l.name}`} title={l.phone}>
                        <Phone className="size-4" />
                      </a>
                      <a href={whatsappLink(l.phone)} target="_blank" rel="noreferrer" className="icon-btn" aria-label={`WhatsApp a ${l.name}`}>
                        <MessageCircle className="size-4" />
                      </a>
                      <form key={l.status} action={updateLeadStatus.bind(null, l.id)}>
                        <AutoSubmitSelect
                          name="status"
                          defaultValue={l.status}
                          aria-label={`Estado de ${l.name}`}
                          className={`chip cursor-pointer border-0 py-1 outline-none ${meta.tone}`}
                        >
                          {LEAD_STATUSES.map((s) => (
                            <option key={s.value} value={s.value}>{s.label}</option>
                          ))}
                        </AutoSubmitSelect>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted">{total} leads · página {page} de {pages}</span>
              <div className="flex gap-2">
                {page > 1 && <Link className="btn-secondary py-1" href={href({ pagina: String(page - 1) })}>Anterior</Link>}
                {page < pages && <Link className="btn-secondary py-1" href={href({ pagina: String(page + 1) })}>Siguiente</Link>}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="card h-fit">
            <CardTitle title="¿Quién pregunta?" subtitle="Por perfil" />
            {byProfile.length === 0 ? (
              <p className="text-sm text-muted">Aún sin datos.</p>
            ) : (
              <ul className="space-y-2">
                {byProfile
                  .sort((a, b) => b._count - a._count)
                  .map((p) => (
                    <li key={p.profile ?? "-"} className="flex items-center justify-between text-sm">
                      <Link href={href({ perfil: p.profile ?? "", pagina: "" })} className="hover:underline">{p.profile ?? "Sin indicar"}</Link>
                      <span className="font-semibold">{p._count}</span>
                    </li>
                  ))}
              </ul>
            )}
          </div>
          <div className="card h-fit text-sm">
            <CardTitle title="Cómo llegan" />
            <ol className="list-decimal space-y-1.5 pl-4 text-muted">
              <li>Alguien rellena el formulario de <b className="text-ink">raquelrodriguez.es</b> y acepta que le contactes.</li>
              <li>Aparece aquí como <b className="text-ink">Nuevo</b> y se crea una tarea para llamarle mañana.</li>
              <li>Cuando avance, pásalo al <b className="text-ink">CRM</b> desde su ficha.</li>
            </ol>
          </div>
        </div>
      </div>
    </>
  );
}
