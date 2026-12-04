import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft, Sparkles, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/display";
import { InvoiceStatus } from "@/components/invoice-table";
import { ConfirmButton, SubmitButton } from "@/components/ui";
import { aiEnabled } from "@/lib/ai";
import { db } from "@/lib/db";
import { toDateInput } from "@/lib/format";
import { listBusinesses } from "@/lib/queries";
import { deleteInvoice, rereadInvoiceAction, saveInvoice } from "../actions";
import { InvoiceForm } from "./invoice-form";

export default async function FacturaPage({ params, searchParams }: PageProps<"/facturas/[id]">) {
  await connection();
  const { id } = await params;
  const sp = await searchParams;
  const [inv, businesses, pending] = await Promise.all([
    db.invoice.findUnique({ where: { id } }),
    listBusinesses(),
    db.invoice.count({ where: { status: { not: "revisada" } } }),
  ]);
  if (!inv) notFound();
  const fileUrl = inv.filePath ? `/api/files/${inv.filePath}` : null;

  return (
    <>
      <Link href="/facturas" className="btn-ghost -ml-3 mb-2">
        <ArrowLeft className="size-4" /> Facturas
      </Link>
      <PageHeader
        title={inv.partyName ?? (inv.type === "ingreso" ? "Factura emitida" : "Gasto")}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            <InvoiceStatus status={inv.status} aiError={inv.aiError} />
            {sp.siguiente && pending > 0 && <span>Quedan {pending} por revisar</span>}
          </span>
        }
        actions={
          <>
            {fileUrl && aiEnabled() && (
              <form action={rereadInvoiceAction.bind(null, id)}>
                <SubmitButton className="btn-secondary" pendingText="Leyendo…">
                  <Sparkles className="size-4" /> Volver a leer con IA
                </SubmitButton>
              </form>
            )}
            <form action={deleteInvoice.bind(null, id)}>
              <ConfirmButton message="¿Borrar esta factura y su archivo?">
                <Trash2 className="size-4" /> Borrar
              </ConfirmButton>
            </form>
          </>
        }
      />
      {inv.aiError && <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{inv.aiError}</p>}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="card flex min-h-80 items-center justify-center overflow-hidden p-2">
          {!fileUrl ? (
            <p className="text-sm text-muted">Sin archivo adjunto (registro manual).</p>
          ) : inv.mimeType === "application/pdf" ? (
            <iframe src={fileUrl} className="h-[75vh] w-full rounded-2xl" title="Factura" />
          ) : (
            <a href={fileUrl} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fileUrl} alt="Factura" className="max-h-[75vh] rounded-2xl object-contain" />
            </a>
          )}
        </div>
        <div className="card">
          <InvoiceForm
            key={inv.updatedAt.toISOString()}
            action={saveInvoice.bind(null, id)}
            businesses={businesses}
            initial={{
              type: inv.type,
              businessId: inv.businessId ?? "",
              date: toDateInput(inv.date),
              number: inv.number ?? "",
              partyName: inv.partyName ?? "",
              partyNif: inv.partyNif ?? "",
              concept: inv.concept ?? "",
              category: inv.category ?? "",
              base: inv.base,
              ivaRate: inv.ivaRate,
              ivaAmount: inv.ivaAmount,
              irpfRate: inv.irpfRate,
              irpfAmount: inv.irpfAmount,
              total: inv.total,
            }}
          />
        </div>
      </div>
    </>
  );
}
