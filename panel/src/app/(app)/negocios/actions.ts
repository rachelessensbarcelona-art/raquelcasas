"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentPeriod, parseAmount } from "@/lib/format";

const str = (v: FormDataEntryValue | null) => (typeof v === "string" && v.trim() ? v.trim() : null);

export async function createBusiness(formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) return;
  await db.business.create({
    data: { name, color: str(formData.get("color")) ?? "#9a7448", description: str(formData.get("description")) },
  });
  revalidatePath("/", "layout");
}

export async function updateBusiness(id: string, formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) return;
  await db.business.update({
    where: { id },
    data: { name, color: str(formData.get("color")) ?? "#9a7448", description: str(formData.get("description")) },
  });
  revalidatePath("/", "layout");
}

export async function deleteBusiness(id: string) {
  await db.business.delete({ where: { id } });
  revalidatePath("/", "layout");
  redirect("/negocios");
}

export async function createKpi(businessId: string, formData: FormData) {
  const name = str(formData.get("name"));
  if (!name) return;
  await db.kpi.create({
    data: {
      businessId,
      name,
      target: parseAmount(formData.get("target")),
      current: parseAmount(formData.get("current")),
      unit: str(formData.get("unit")) ?? "",
      period: str(formData.get("period")) ?? currentPeriod(),
    },
  });
  revalidatePath("/", "layout");
}

export async function updateKpiCurrent(id: string, formData: FormData) {
  await db.kpi.update({ where: { id }, data: { current: parseAmount(formData.get("current")) } });
  revalidatePath("/", "layout");
}

export async function deleteKpi(id: string) {
  await db.kpi.delete({ where: { id } });
  revalidatePath("/", "layout");
}
