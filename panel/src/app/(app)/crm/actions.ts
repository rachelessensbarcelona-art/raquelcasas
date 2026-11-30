"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { CONTACT_STATUSES } from "@/lib/constants";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);
const validStatus = (v: FormDataEntryValue | null) =>
  CONTACT_STATUSES.some((s) => s.value === v) ? String(v) : "nuevo";

function contactData(formData: FormData) {
  return {
    name: str(formData.get("name")) ?? "Sin nombre",
    email: str(formData.get("email")),
    phone: str(formData.get("phone")),
    company: str(formData.get("company")),
    notes: str(formData.get("notes")),
    status: validStatus(formData.get("status")),
    businessId: str(formData.get("businessId")),
  };
}

export async function createContact(formData: FormData) {
  await db.contact.create({ data: contactData(formData) });
  revalidatePath("/", "layout");
}

export async function updateContact(id: string, formData: FormData) {
  await db.contact.update({ where: { id }, data: contactData(formData) });
  revalidatePath("/", "layout");
  redirect("/crm");
}

export async function updateContactStatus(id: string, formData: FormData) {
  await db.contact.update({ where: { id }, data: { status: validStatus(formData.get("status")) } });
  revalidatePath("/", "layout");
}

export async function deleteContact(id: string) {
  await db.contact.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/crm");
}

export async function deleteList(id: string) {
  await db.contactList.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/crm");
}

export async function moveListToBusiness(id: string, formData: FormData) {
  const businessId = str(formData.get("businessId"));
  await db.$transaction([
    db.contactList.update({ where: { id }, data: { businessId } }),
    db.contact.updateMany({ where: { listId: id }, data: { businessId } }),
  ]);
  revalidatePath("/", "layout");
}
