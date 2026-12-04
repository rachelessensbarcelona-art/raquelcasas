"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { parseDateInput } from "@/lib/format";

export async function createTask(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const businessId = String(formData.get("businessId") ?? "") || null;
  await db.task.create({
    data: {
      title,
      businessId,
      priority: String(formData.get("priority") ?? "media"),
      dueDate: parseDateInput(formData.get("dueDate")),
    },
  });
  revalidatePath("/", "layout");
}

export async function toggleTask(id: string, done: boolean) {
  await db.task.update({ where: { id }, data: { done } });
  revalidatePath("/", "layout");
}

export async function deleteTask(id: string) {
  await db.task.delete({ where: { id } });
  revalidatePath("/", "layout");
}
