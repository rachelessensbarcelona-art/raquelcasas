import { revalidatePath } from "next/cache";
import { createInvoiceFromFile } from "@/lib/invoices";

export const maxDuration = 120;

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif", "application/pdf"];

export async function POST(request: Request) {
  const form = await request.formData();
  const file = form.get("file");
  const type = form.get("type") === "ingreso" ? "ingreso" : "gasto";
  const businessId = (form.get("businessId") as string) || null;
  if (!(file instanceof File)) return Response.json({ error: "Falta el archivo" }, { status: 400 });
  if (!ACCEPTED.includes(file.type)) {
    return Response.json({ error: "Formato no admitido. Sube una foto (JPG/PNG) o un PDF." }, { status: 400 });
  }
  try {
    const invoice = await createInvoiceFromFile({
      data: Buffer.from(await file.arrayBuffer()),
      mimeType: file.type,
      fileName: file.name,
      type,
      businessId,
    });
    revalidatePath("/", "layout");
    return Response.json({
      id: invoice.id,
      partyName: invoice.partyName,
      total: invoice.total,
      aiError: invoice.aiError,
    });
  } catch (e) {
    console.error(e);
    return Response.json({ error: "No se ha podido procesar el archivo (¿foto en formato HEIC?)." }, { status: 500 });
  }
}
