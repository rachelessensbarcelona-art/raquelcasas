"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { describeAiError } from "@/lib/ai";
import { db } from "@/lib/db";
import { parseAmount, parseDateInput } from "@/lib/format";
import { rereadInvoice } from "@/lib/invoices";
import { deleteStoredFile } from "@/lib/storage";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function saveInvoice(id: string, formData: FormData) {
  await db.invoice.update({
    where: { id },
    data: {
      type: formData.get("type") === "ingreso" ? "ingreso" : "gasto",
      businessId: str(formData.get("businessId")),
      date: parseDateInput(formData.get("date")) ?? new Date(),
      number: str(formData.get("number")),
      partyName: str(formData.get("partyName")),
      partyNif: str(formData.get("partyNif")),
      concept: str(formData.get("concept")),
      category: str(formData.get("category")),
      base: parseAmount(formData.get("base")),
      ivaRate: parseAmount(formData.get("ivaRate")),
      ivaAmount: parseAmount(formData.get("ivaAmount")),
      irpfRate: parseAmount(formData.get("irpfRate")),
      irpfAmount: parseAmount(formData.get("irpfAmount")),
      total: parseAmount(formData.get("total")),
      status: "revisada",
      aiError: null,
    },
  });
  revalidatePath("/", "layout");
  // Encadena la revisión: salta a la siguiente factura pendiente
  const next = await db.invoice.findFirst({ where: { status: { not: "revisada" } }, orderBy: { createdAt: "asc" } });
  redirect(next ? `/facturas/${next.id}?siguiente=1` : "/facturas?revisadas=1");
}

export async function deleteInvoice(id: string) {
  const inv = await db.invoice.delete({ where: { id } });
  if (inv.filePath) await deleteStoredFile(inv.filePath);
  revalidatePath("/", "layout");
  redirect("/facturas");
}

export async function rereadInvoiceAction(id: string) {
  try {
    await rereadInvoice(id);
  } catch (e) {
    await db.invoice.update({ where: { id }, data: { aiError: describeAiError(e) } });
  }
  revalidatePath("/", "layout");
}

export async function createManualInvoice(formData: FormData) {
  const inv = await db.invoice.create({
    data: { type: formData.get("type") === "ingreso" ? "ingreso" : "gasto", date: new Date(), status: "pendiente" },
  });
  revalidatePath("/", "layout");
  redirect(`/facturas/${inv.id}`);
}
