"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { crmStatusFor, isLeadStatus } from "@/lib/leads";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** Lista del CRM donde caen los leads de la web (una por origen). */
async function webList(source: string, businessId: string | null) {
  const name = `Web · ${source}`;
  const existing = await db.contactList.findFirst({ where: { name } });
  if (existing) return existing;
  return db.contactList.create({ data: { name, source: "Formulario web", businessId } });
}

export async function updateLeadStatus(id: string, formData: FormData) {
  const status = formData.get("status");
  if (!isLeadStatus(status)) return;
  const lead = await db.lead.update({ where: { id }, data: { status } });
  // Si ya está en el CRM, el contacto sigue el mismo estado.
  if (lead.contactId) {
    await db.contact.update({ where: { id: lead.contactId }, data: { status: crmStatusFor(status) } });
  }
  revalidatePath("/", "layout");
}

export async function updateLead(id: string, formData: FormData) {
  const status = formData.get("status");
  const data = {
    notes: str(formData.get("notes")),
    email: str(formData.get("email")),
    businessId: str(formData.get("businessId")),
    ...(isLeadStatus(status) ? { status } : {}),
  };
  const lead = await db.lead.update({ where: { id }, data });
  if (lead.contactId) {
    await db.contact.update({
      where: { id: lead.contactId },
      data: { status: crmStatusFor(lead.status), email: lead.email, businessId: lead.businessId },
    });
  }
  revalidatePath("/", "layout");
}

/** Crea (o reutiliza) el contacto del CRM para este lead. */
export async function sendLeadToCrm(id: string) {
  const lead = await db.lead.findUniqueOrThrow({ where: { id } });
  if (lead.contactId) redirect(`/crm/${lead.contactId}`);

  // ¿Ya existe en el CRM con el mismo teléfono o email?
  const digits = lead.phone.replace(/[^\d]/g, "").slice(-9);
  const candidates = await db.contact.findMany({
    where: { OR: [{ phone: { contains: digits } }, ...(lead.email ? [{ email: lead.email }] : [])] },
    include: { lead: { select: { id: true } } },
    take: 5,
  });
  const match = candidates.find((c) => !c.lead);

  const details = [
    lead.profile && `Perfil: ${lead.profile}`,
    lead.project && `Proyecto: ${lead.project}`,
    lead.message && `Mensaje: ${lead.message}`,
    `Llegó por la web (${lead.source}) el ${new Intl.DateTimeFormat("es-ES", { dateStyle: "long", timeStyle: "short" }).format(lead.createdAt)}.`,
    lead.notes && `Notas: ${lead.notes}`,
  ]
    .filter(Boolean)
    .join("\n");

  let contactId: string;
  if (match) {
    await db.contact.update({
      where: { id: match.id },
      data: { notes: [match.notes, details].filter(Boolean).join("\n\n") },
    });
    contactId = match.id;
  } else {
    const list = await webList(lead.source, lead.businessId);
    const contact = await db.contact.create({
      data: {
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        company: null,
        status: crmStatusFor(lead.status),
        notes: details,
        extra: JSON.stringify({ Perfil: lead.profile ?? "", Proyecto: lead.project ?? "", Origen: lead.source }),
        listId: list.id,
        businessId: lead.businessId,
      },
    });
    contactId = contact.id;
  }
  await db.lead.update({ where: { id }, data: { contactId } });
  revalidatePath("/", "layout");
  redirect(`/leads/${id}?crm=1`);
}

/** Borra el lead (derecho de supresión). El contacto del CRM, si existe, se borra aparte. */
export async function deleteLead(id: string) {
  await db.lead.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/leads");
}
