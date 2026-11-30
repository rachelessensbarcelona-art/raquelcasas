import { Trash2 } from "lucide-react";
import { createKpi, deleteKpi, updateKpiCurrent } from "@/app/(app)/negocios/actions";
import { currentPeriod, number } from "@/lib/format";
import { SubmitButton } from "./ui";

type KpiRow = { id: string; name: string; target: number; current: number; unit: string; period: string };

export function KpiProgress({ kpi, editable = false }: { kpi: KpiRow; editable?: boolean }) {
  const pct = kpi.target > 0 ? Math.min(100, Math.round((kpi.current / kpi.target) * 100)) : 0;
  const unit = kpi.unit ? ` ${kpi.unit}` : "";
  return (
    <div className="group space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <p className="text-sm font-medium">{kpi.name}</p>
        <p className="text-xs text-muted">
          <span className="font-semibold text-ink">{number(kpi.current)}</span> / {number(kpi.target)}
          {unit} · {pct}%
        </p>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-brand-50" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${pct}%` }} />
      </div>
      {editable && (
        <div className="flex items-center gap-2">
          <form key={kpi.current} action={updateKpiCurrent.bind(null, kpi.id)} className="flex items-center gap-2">
            <input name="current" defaultValue={kpi.current} className="input w-28 py-1" inputMode="decimal" aria-label="Valor actual" />
            <SubmitButton className="btn-secondary py-1" pendingText="…">
              Actualizar
            </SubmitButton>
          </form>
          <form action={deleteKpi.bind(null, kpi.id)}>
            <button className="btn-ghost py-1" aria-label="Borrar KPI">
              <Trash2 className="size-4" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export function KpiForm({ businessId }: { businessId: string }) {
  return (
    <form action={createKpi.bind(null, businessId)} className="space-y-3">
      <label className="block">
        <span className="label">Objetivo</span>
        <input name="name" className="input" placeholder="Ej.: Ventas del mes, Nuevos clientes…" required />
      </label>
      <div className="grid grid-cols-3 gap-2">
        <label className="block">
          <span className="label">Meta</span>
          <input name="target" className="input" inputMode="decimal" required />
        </label>
        <label className="block">
          <span className="label">Actual</span>
          <input name="current" className="input" inputMode="decimal" defaultValue="0" />
        </label>
        <label className="block">
          <span className="label">Unidad</span>
          <input name="unit" className="input" placeholder="€, clientes…" />
        </label>
      </div>
      <label className="block">
        <span className="label">Mes</span>
        <input type="month" name="period" className="input" defaultValue={currentPeriod()} />
      </label>
      <div className="flex justify-end">
        <SubmitButton>Crear objetivo</SubmitButton>
      </div>
    </form>
  );
}

