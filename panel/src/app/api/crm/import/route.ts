import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { normalizeStatus } from "@/lib/contact-import";

const Body = z.object({
  listName: z.string().min(1),
  source: z.string().optional(),
  businessId: z.string().nullable(),
  headers: z.array(z.string()),
  rows: z.array(z.array(z.string())),
  mapping: z.record(z.string(), z.number()),
  skipDuplicates: z.boolean(),
});

export async function POST(request: Request) {
  const parsed = Body.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Datos de importación no válidos" }, { status: 400 });
  const { listName, source, businessId, headers, rows, mapping, skipDuplicates } = parsed.data;
  if (mapping.name === undefined) return Response.json({ error: "Indica qué columna es el nombre" }, { status: 400 });

  const mappedCols = new Set(Object.values(mapping));
  const get = (row: string[], key: string) => {
    const idx = mapping[key];
    return idx === undefined ? "" : (row[idx] ?? "").trim();
  };

  // Para evitar duplicados dentro del mismo negocio
  const existing = skipDuplicates
    ? await db.contact.findMany({ where: { businessId }, select: { email: true, phone: true } })
    : [];
  const seenEmails = new Set(existing.map((c) => c.email?.toLowerCase()).filter(Boolean));
  const seenPhones = new Set(existing.map((c) => c.phone?.replace(/\D/g, "")).filter(Boolean));

  const list = await db.contactList.create({ data: { name: listName, source, businessId } });
  let skipped = 0;
  const data = [];
  for (const row of rows) {
    const name = [get(row, "name"), get(row, "lastName")].filter(Boolean).join(" ");
    const email = get(row, "email") || null;
    const phone = get(row, "phone") || null;
    if (!name && !email && !phone) continue;
    if (skipDuplicates) {
      const e = email?.toLowerCase();
      const p = phone?.replace(/\D/g, "");
      if ((e && seenEmails.has(e)) || (p && p.length >= 6 && seenPhones.has(p))) {
        skipped++;
        continue;
      }
      if (e) seenEmails.add(e);
      if (p) seenPhones.add(p);
    }
    const extra: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (!mappedCols.has(i) && row[i]) extra[h] = row[i];
    });
    data.push({
      name: name || email || phone || "Sin nombre",
      email,
      phone,
      company: get(row, "company") || null,
      status: normalizeStatus(get(row, "status")),
      notes: get(row, "notes") || null,
      extra: Object.keys(extra).length ? JSON.stringify(extra) : null,
      listId: list.id,
      businessId,
    });
  }
  if (data.length) await db.contact.createMany({ data });
  revalidatePath("/", "layout");
  return Response.json({ listId: list.id, imported: data.length, skipped });
}
