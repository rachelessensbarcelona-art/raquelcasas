import Link from "next/link";
import { connection } from "next/server";
import { Database, Plus, Search, Trash2, Upload, Users } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { BusinessTag, CardTitle, EmptyState, Initials, PageHeader } from "@/components/display";
import { AutoSubmitSelect, ConfirmButton, Modal } from "@/components/ui";
import { CONTACT_STATUSES, statusMeta } from "@/lib/constants";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { listBusinesses } from "@/lib/queries";
import type { Prisma } from "@prisma/client";
import { createContact, deleteList, moveListToBusiness, updateContactStatus } from "./actions";

const PAGE_SIZE = 50;

export default async function CrmPage({ searchParams }: PageProps<"/crm">) {
  await connection();
  const sp = await searchParams;
  const get = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const q = get("q");
  const negocio = get("negocio");
  const lista = get("lista");
  const estado = get("estado");
  const page = Math.max(1, Number(get("pagina")) || 1);

  const base: Prisma.ContactWhereInput = {
    ...(negocio ? { businessId: negocio } : {}),
    ...(lista ? { listId: lista } : {}),
    ...(q
      ? { OR: [{ name: { contains: q } }, { email: { contains: q } }, { phone: { contains: q } }, { company: { contains: q } }] }
      : {}),
  };
  const where = { ...base, ...(estado ? { status: estado } : {}) };

  const [businesses, lists, contacts, total, byStatus] = await Promise.all([
    listBusinesses(),
    db.contactList.findMany({ include: { business: true, _count: { select: { contacts: true } } }, orderBy: { createdAt: "desc" } }),
    db.contact.findMany({
      where,
      include: { business: true, list: true },
      orderBy: { updatedAt: "desc" },
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE,
    }),
    db.contact.count({ where }),
    db.contact.groupBy({ by: ["status"], where: base, _count: true }),
  ]);
  const totalBase = byStatus.reduce((s, x) => s + x._count, 0);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const href = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ q, negocio, lista, estado, ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/crm?${p}`;
  };
  const imported = get("importados");

  return (
    <>
      <PageHeader
        title="CRM"
        subtitle="Contactos y leads de todas tus empresas"
        actions={
          <>
            <Link href={`/crm/importar${negocio ? `?negocio=${negocio}` : ""}`} className="btn-secondary">
              <Upload className="size-4" /> Importar Excel / PDF
            </Link>
            <Modal title="Nuevo contacto" trigger={<><Plus className="size-4" /> Contacto</>}>
              <ContactForm action={createContact} businesses={businesses} defaults={{ businessId: negocio }} />
            </Modal>
          </>
        }
      />

      {imported && (
        <p className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          ✓ Importados {imported} contactos{Number(get("omitidos")) > 0 ? ` · ${get("omitidos")} duplicados omitidos` : ""}.
        </p>
      )}

      {/* Embudo por estado */}
      <div className="mb-4 grid grid-cols-3 gap-2 sm:grid-cols-6">
        <Link href={href({ estado: "", pagina: "" })} className={`card p-3 ${!estado ? "ring-2 ring-brand-600" : ""}`}>
          <p className="text-xs text-muted">Todos</p>
          <p className="text-xl font-bold">{totalBase}</p>
        </Link>
        {CONTACT_STATUSES.map((s) => (
          <Link key={s.value} href={href({ estado: s.value, pagina: "" })} className={`card p-3 ${estado === s.value ? "ring-2 ring-brand-600" : ""}`}>
            <p className="text-xs text-muted">{s.label}</p>
            <p className="text-xl font-bold">{byStatus.find((x) => x.status === s.value)?._count ?? 0}</p>
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
        <div className="card min-w-0">
          <form className="mb-4 flex flex-col gap-2 sm:flex-row" action="/crm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 size-4 text-muted" />
              <input name="q" defaultValue={q} placeholder="Buscar nombre, email, teléfono, empresa…" className="input pl-9" />
            </div>
            <select name="negocio" defaultValue={negocio} className="input sm:w-44">
              <option value="">Todas las empresas</option>
              {businesses.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select name="lista" defaultValue={lista} className="input sm:w-44">
              <option value="">Todas las bases</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
            </select>
            {estado && <input type="hidden" name="estado" value={estado} />}
            <button className="btn-secondary">Filtrar</button>
          </form>

          {contacts.length === 0 ? (
            <EmptyState icon={<Users className="size-5" />} title="No hay contactos">
              Importa una base de datos desde Excel, CSV o PDF, o añade contactos a mano.
            </EmptyState>
          ) : (
            <div className="-mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[760px] text-sm">
                <thead>
                  <tr className="border-b border-line">
                    <th className="table-head py-2">Contacto</th>
                    <th className="table-head py-2">Teléfono</th>
                    <th className="table-head py-2">Empresa</th>
                    <th className="table-head py-2">Empresa</th>
                    <th className="table-head py-2">Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((c) => (
                    <tr key={c.id} className="border-b border-line last:border-0">
                      <td className="py-2.5 pr-3">
                        <Link href={`/crm/${c.id}`} className="flex items-center gap-3 hover:underline">
                          <Initials name={c.name} color={c.business?.color} />
                          <span className="min-w-0">
                            <span className="block truncate font-semibold">{c.name}</span>
                            <span className="block truncate text-xs text-muted">{c.email ?? c.list?.name ?? "—"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className="py-2.5 pr-3 whitespace-nowrap">
                        {c.phone ? <a href={`tel:${c.phone}`} className="hover:underline">{c.phone}</a> : <span className="text-muted">—</span>}
                      </td>
                      <td className="max-w-40 truncate py-2.5 pr-3">{c.company ?? <span className="text-muted">—</span>}</td>
                      <td className="py-2.5 pr-3"><BusinessTag business={c.business} /></td>
                      <td className="py-2.5">
                        <form key={c.status} action={updateContactStatus.bind(null, c.id)}>
                          <AutoSubmitSelect
                            name="status"
                            defaultValue={c.status}
                            aria-label="Estado"
                            className={`chip cursor-pointer border-0 py-1 outline-none ${statusMeta(c.status).tone}`}
                          >
                            {CONTACT_STATUSES.map((s) => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </AutoSubmitSelect>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {pages > 1 && (
            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-muted">{total} contactos · página {page} de {pages}</span>
              <div className="flex gap-2">
                {page > 1 && <Link className="btn-secondary py-1" href={href({ pagina: String(page - 1) })}>Anterior</Link>}
                {page < pages && <Link className="btn-secondary py-1" href={href({ pagina: String(page + 1) })}>Siguiente</Link>}
              </div>
            </div>
          )}
        </div>

        {/* Bases de datos importadas */}
        <div className="card h-fit">
          <CardTitle title="Bases de datos" subtitle={`${lists.length} importadas`} />
          {lists.length === 0 ? (
            <p className="text-sm text-muted">Aún no has importado ninguna.</p>
          ) : (
            <ul className="space-y-3">
              {lists.map((l) => (
                <li key={l.id} className="rounded-2xl border border-line p-3">
                  <div className="flex items-start gap-2">
                    <Database className="mt-0.5 size-4 shrink-0 text-brand-600" />
                    <Link href={href({ lista: l.id, pagina: "" })} className="min-w-0 flex-1 hover:underline">
                      <p className="truncate text-sm font-semibold">{l.name}</p>
                      <p className="text-xs text-muted">
                        {l._count.contacts} contactos · {date(l.createdAt)}
                      </p>
                    </Link>
                    <form action={deleteList.bind(null, l.id)}>
                      <ConfirmButton className="btn-ghost p-1" message={`¿Borrar la base "${l.name}" y sus ${l._count.contacts} contactos?`}>
                        <Trash2 className="size-4" />
                      </ConfirmButton>
                    </form>
                  </div>
                  <form key={l.businessId ?? ""} action={moveListToBusiness.bind(null, l.id)} className="mt-2">
                    <AutoSubmitSelect name="businessId" defaultValue={l.businessId ?? ""} className="input py-1 text-xs" aria-label="Negocio de la base">
                      <option value="">Sin empresa</option>
                      {businesses.map((b) => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </AutoSubmitSelect>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
