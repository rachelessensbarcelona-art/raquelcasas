import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Mail, Phone, Trash2 } from "lucide-react";
import { ContactForm } from "@/components/contact-form";
import { CardTitle, Initials, PageHeader } from "@/components/display";
import { ConfirmButton } from "@/components/ui";
import { db } from "@/lib/db";
import { date } from "@/lib/format";
import { listBusinesses } from "@/lib/queries";
import { deleteContact, updateContact } from "../actions";

export default async function ContactPage({ params }: PageProps<"/crm/[id]">) {
  await connection();
  const { id } = await params;
  const [contact, businesses] = await Promise.all([
    db.contact.findUnique({ where: { id }, include: { list: true, business: true } }),
    listBusinesses(),
  ]);
  if (!contact) notFound();
  const extra: Record<string, string> = contact.extra ? JSON.parse(contact.extra) : {};

  return (
    <>
      <Link href="/crm" className="btn-ghost -ml-3 mb-2">
        <ArrowLeft className="size-4" /> CRM
      </Link>
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            <Initials name={contact.name} color={contact.business?.color} />
            {contact.name}
          </span>
        }
        subtitle={`Alta: ${date(contact.createdAt)}${contact.list ? ` · Base: ${contact.list.name}` : ""}`}
        actions={
          <>
            {contact.phone && (
              <a href={`https://wa.me/${contact.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer" className="btn-secondary">
                <Phone className="size-4" /> WhatsApp
              </a>
            )}
            {contact.email && (
              <a href={`mailto:${contact.email}`} className="btn-secondary">
                <Mail className="size-4" /> Email
              </a>
            )}
            <form action={deleteContact.bind(null, id)}>
              <ConfirmButton message="¿Borrar este contacto?">
                <Trash2 className="size-4" /> Borrar
              </ConfirmButton>
            </form>
          </>
        }
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_340px]">
        <div className="card">
          <ContactForm action={updateContact.bind(null, id)} businesses={businesses} defaults={contact} />
        </div>
        <div className="card h-fit">
          <CardTitle title="Datos del archivo original" subtitle="Columnas que no se relacionaron al importar" />
          {Object.keys(extra).length === 0 ? (
            <p className="text-sm text-muted">No hay datos adicionales.</p>
          ) : (
            <dl className="space-y-2 text-sm">
              {Object.entries(extra).map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs text-muted">{k}</dt>
                  <dd className="break-words font-medium">{v}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </div>
    </>
  );
}
