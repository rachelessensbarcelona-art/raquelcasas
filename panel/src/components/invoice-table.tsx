import Link from "next/link";
import { Receipt } from "lucide-react";
import { date, money } from "@/lib/format";
import { BusinessTag, EmptyState, Initials } from "./display";

type Row = {
  id: string;
  type: string;
  status: string;
  date: Date | null;
  partyName: string | null;
  concept: string | null;
  total: number;
  aiError: string | null;
  business: { name: string; color: string } | null;
};

export function InvoiceStatus({ status, aiError }: { status: string; aiError?: string | null }) {
  if (status === "revisada") return <span className="chip bg-brand-50 text-brand-700">● Revisada</span>;
  if (aiError) return <span className="chip bg-rose-50 text-rose-700">● Revisar datos</span>;
  return <span className="chip bg-amber-50 text-amber-700">● Pendiente</span>;
}

export function InvoiceTable({ invoices, compact = false }: { invoices: Row[]; compact?: boolean }) {
  if (invoices.length === 0) {
    return (
      <EmptyState icon={<Receipt className="size-5" />} title="Sin facturas">
        Haz una foto a un ticket o sube un PDF y la app leerá los datos por ti.
      </EmptyState>
    );
  }
  return (
    <div className="-mx-5 overflow-x-auto px-5">
      <table className="w-full min-w-[640px] text-sm">
        <thead>
          <tr className="border-b border-line">
            <th className="table-head py-2">{compact ? "Proveedor / cliente" : "Proveedor / cliente"}</th>
            <th className="table-head py-2">Fecha</th>
            <th className="table-head py-2">Tipo</th>
            {!compact && <th className="table-head py-2">Empresa</th>}
            <th className="table-head py-2">Estado</th>
            <th className="table-head py-2 text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv.id} className="border-b border-line last:border-0 hover:bg-canvas/60">
              <td className="py-2.5 pr-3">
                <Link href={`/facturas/${inv.id}`} className="flex items-center gap-3">
                  <Initials name={inv.partyName ?? "?"} color={inv.business?.color} />
                  <span className="min-w-0">
                    <span className="block max-w-56 truncate font-semibold">{inv.partyName ?? "Sin datos"}</span>
                    <span className="block max-w-56 truncate text-xs text-muted">{inv.concept ?? "—"}</span>
                  </span>
                </Link>
              </td>
              <td className="whitespace-nowrap py-2.5 pr-3">{date(inv.date)}</td>
              <td className="py-2.5 pr-3">
                {inv.type === "ingreso" ? (
                  <span className="chip bg-brand-100 text-brand-800">Ingreso</span>
                ) : (
                  <span className="chip bg-slate-100 text-slate-700">Gasto</span>
                )}
              </td>
              {!compact && (
                <td className="py-2.5 pr-3">
                  <BusinessTag business={inv.business} />
                </td>
              )}
              <td className="py-2.5 pr-3">
                <InvoiceStatus status={inv.status} aiError={inv.aiError} />
              </td>
              <td className={`whitespace-nowrap py-2.5 text-right font-semibold ${inv.type === "ingreso" ? "text-brand-700" : ""}`}>
                {inv.type === "ingreso" ? "+" : "−"}
                {money(inv.total)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
