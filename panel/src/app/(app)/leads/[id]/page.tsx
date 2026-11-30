import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Mail, MessageCircle, Phone, ShieldCheck, Trash2, Users } from "lucide-react";
import { CardTitle, Initials, PageHeader } from "@/components/display";
import { ConfirmButton, SubmitButton } from "@/components/ui";
import { db } from "@/lib/db";
import { LEAD_STATUSES, leadStatusMeta, timeAgo, whatsappLink } from "@/lib/leads";
import { listBusinesses } from "@/lib/queries";
import { deleteLead, sendLeadToCrm, updateLead } from "../actions";

const fullDate = new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short" });

export default async function LeadPage({ params, searchParams }: PageProps<"/leads/[id]">) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;
  const [lead, businesses] = await Promise.all([
    db.lead.findUnique({ where: { id }, include: { business: true, contact: true } }),
    listBusinesses(),
  ]);
  if (!lead) notFound();
  // Al abrir la ficha, deja de contar como "sin abrir".
  if (!lead.seenAt) await db.lead.update({ where: { id }, data: { seenAt: new Date() } });

  const meta = leadStatusMeta(lead.status);
  const rows: [string, string | null][] = [
    ["Teléfono", lead.phone],
    ["Email", lead.email],
    ["Perfil", lead.profile],
    ["Viviendas o proyecto", lead.project],
    ["Mensaje", lead.message],
    ["Página", lead.page],
    ["Campaña", [lead.utmSource, lead.utmMedium, lead.utmCampaign].filter(Boolean).join(" · ") || null],
  ];

  return (
    <>
      <Link href="/leads" className="btn-ghost -ml-3 mb-2">
        <ArrowLeft className="size-4" /> Leads web
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <Initials name={lead.name} color={lead.business?.color} />
            {lead.name}
            <span className={`chip ${meta.tone}`}>{meta.label}</span>
          </span>
        }
        subtitle={`Llegó ${timeAgo(lead.createdAt)} desde ${lead.source}`}
        actions={
          <>
            <a href={`tel:${lead.phone}`} className="btn-primary">
              <Phone className="size-4" /> Llamar
            </a>
            <a href={whatsappLink(lead.phone)} target="_blank" rel="noreferrer" className="btn-secondary">
              <MessageCircle className="size-4" /> WhatsApp
            </a>
            {lead.email && (
              <a href={`mailto:${lead.email}`} className="btn-secondary">
                <Mail className="size-4" /> Email
              </a>
            )}
          </>
        }
      />

      {sp.crm === "1" && lead.contact && (
        <p className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800">
          ✓ Ya está en el CRM.{" "}
          <Link href={`/crm/${lead.contact.id}`} className="font-semibold underline">Abrir contacto</Link>
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <div className="space-y-4">
          <div className="card">
            <CardTitle title="Lo que nos contó" subtitle={fullDate.format(lead.createdAt)} />
            <dl className="divide-y divide-line text-sm">
              {rows
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="grid grid-cols-[140px_1fr] gap-3 py-2.5">
                    <dt className="text-muted">{k}</dt>
                    <dd className="whitespace-pre-wrap break-words font-medium">{v}</dd>
                  </div>
                ))}
            </dl>
          </div>

          <form action={updateLead.bind(null, id)} className="card space-y-4">
            <CardTitle title="Seguimiento" />
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-semibold text-muted">Estado</span>
                <select name="status" defaultValue={lead.status} className="input">
                  {LEAD_STATUSES.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm">
                <span className="mb-1 block text-xs font-semibold text-muted">Empresa</span>
                <select name="businessId" defaultValue={lead.businessId ?? ""} className="input">
                  <option value="">Sin empresa</option>
                  {businesses.map((b) => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-muted">Email</span>
                <input name="email" type="email" defaultValue={lead.email ?? ""} placeholder="Si te lo da por teléfono" className="input" />
              </label>
              <label className="block text-sm sm:col-span-2">
                <span className="mb-1 block text-xs font-semibold text-muted">Notas</span>
                <textarea name="notes" rows={5} defaultValue={lead.notes ?? ""} placeholder="Qué hablasteis, próxima fecha, nº de viviendas…" className="input" />
              </label>
            </div>
            <SubmitButton>Guardar</SubmitButton>
          </form>
        </div>

        <div className="space-y-4">
          <div className="card h-fit">
            <CardTitle title="CRM" subtitle={lead.contact ? "Vinculado" : "Todavía no está en el CRM"} />
            {lead.contact ? (
              <Link href={`/crm/${lead.contact.id}`} className="btn-secondary w-full justify-center">
                <Users className="size-4" /> Abrir en el CRM
              </Link>
            ) : (
              <form action={sendLeadToCrm.bind(null, id)}>
                <SubmitButton className="btn-primary w-full justify-center" pendingText="Pasando…">
                  <Users className="size-4" /> Pasar al CRM
                </SubmitButton>
                <p className="mt-2 text-xs text-muted">Si ya existe un contacto con el mismo teléfono o email, se le añaden estos datos en lugar de duplicarlo.</p>
              </form>
            )}
          </div>

          <div className="card h-fit text-sm">
            <CardTitle title="Consentimiento" />
            <p className="flex items-start gap-2 text-muted">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <span>
                Aceptó el {fullDate.format(lead.consentAt)}:<br />
                <i className="text-ink">«{lead.consentText}»</i>
              </span>
            </p>
            <form action={deleteLead.bind(null, id)} className="mt-4">
              <ConfirmButton className="btn-danger w-full justify-center" message={`¿Borrar a ${lead.name}? Úsalo si te pide que borres sus datos. No se puede deshacer.`}>
                <Trash2 className="size-4" /> Borrar sus datos
              </ConfirmButton>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}
