"use client";

import { useState } from "react";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, IRPF_RATES, IVA_RATES } from "@/lib/constants";
import { parseAmount, round2 } from "@/lib/format";
import { SubmitButton } from "@/components/ui";

type Values = {
  type: string;
  businessId: string;
  date: string;
  number: string;
  partyName: string;
  partyNif: string;
  concept: string;
  category: string;
  base: number;
  ivaRate: number;
  ivaAmount: number;
  irpfRate: number;
  irpfAmount: number;
  total: number;
};

// Los importes se editan como texto para poder escribir "10,5"; se convierten al calcular
type Amounts = { base: string; ivaAmount: string; irpfAmount: string; total: string };
const AMOUNT_KEYS = ["base", "ivaAmount", "irpfAmount", "total"] as const;
const fmt = (x: number) => String(x).replace(".", ",");

const n = (v: string) => parseAmount(v);

export function InvoiceForm({
  action,
  businesses,
  initial,
}: {
  action: (formData: FormData) => Promise<void>;
  businesses: { id: string; name: string }[];
  initial: Values;
}) {
  const [v, setV] = useState(initial);
  const [amounts, setAmounts] = useState<Amounts>(
    Object.fromEntries(AMOUNT_KEYS.map((k) => [k, fmt(initial[k])])) as Amounts,
  );
  const set = (patch: Partial<Values>) => setV((x) => ({ ...x, ...patch }));
  const setAmount = (key: keyof Amounts, text: string) => setAmounts((a) => ({ ...a, [key]: text }));

  // Al cambiar base o tipos se recalculan cuotas y total (se pueden corregir a mano después)
  const recalc = (patch: { base?: string; ivaRate?: number; irpfRate?: number }) => {
    const baseText = patch.base ?? amounts.base;
    const base = n(baseText);
    const ivaRate = patch.ivaRate ?? v.ivaRate;
    const irpfRate = patch.irpfRate ?? v.irpfRate;
    const ivaAmount = round2((base * ivaRate) / 100);
    const irpfAmount = round2((base * irpfRate) / 100);
    set({ ivaRate, irpfRate });
    setAmounts({ base: baseText, ivaAmount: fmt(ivaAmount), irpfAmount: fmt(irpfAmount), total: fmt(round2(base + ivaAmount - irpfAmount)) });
  };

  const categories = v.type === "ingreso" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const check = round2(n(amounts.base) + n(amounts.ivaAmount) - n(amounts.irpfAmount));
  const mismatch = Math.abs(check - n(amounts.total)) > 0.02;

  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <div className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1 sm:col-span-2">
        {(["gasto", "ingreso"] as const).map((t) => (
          <label key={t} className={`cursor-pointer rounded-full py-2 text-center text-sm font-semibold ${v.type === t ? "bg-brand-600 text-white" : "text-muted"}`}>
            <input type="radio" name="type" value={t} checked={v.type === t} onChange={() => set({ type: t, category: "" })} className="sr-only" />
            {t === "gasto" ? "Gasto" : "Ingreso"}
          </label>
        ))}
      </div>
      <label className="block">
        <span className="label">Fecha</span>
        <input type="date" name="date" className="input" value={v.date} onChange={(e) => set({ date: e.target.value })} required />
      </label>
      <label className="block">
        <span className="label">Nº factura / ticket</span>
        <input name="number" className="input" value={v.number} onChange={(e) => set({ number: e.target.value })} />
      </label>
      <label className="block">
        <span className="label">{v.type === "ingreso" ? "Cliente" : "Proveedor"}</span>
        <input name="partyName" className="input" value={v.partyName} onChange={(e) => set({ partyName: e.target.value })} />
      </label>
      <label className="block">
        <span className="label">NIF / CIF</span>
        <input name="partyNif" className="input" value={v.partyNif} onChange={(e) => set({ partyNif: e.target.value })} />
      </label>
      <label className="block sm:col-span-2">
        <span className="label">Concepto</span>
        <input name="concept" className="input" value={v.concept} onChange={(e) => set({ concept: e.target.value })} />
      </label>
      <label className="block">
        <span className="label">Categoría</span>
        <select name="category" className="input" value={v.category} onChange={(e) => set({ category: e.target.value })}>
          <option value="">—</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </label>
      <label className="block">
        <span className="label">Empresa</span>
        <select name="businessId" className="input" value={v.businessId} onChange={(e) => set({ businessId: e.target.value })}>
          <option value="">Sin empresa</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-canvas p-4 sm:col-span-2 sm:grid-cols-3">
        <label className="block col-span-2 sm:col-span-1">
          <span className="label">Base imponible €</span>
          <input name="base" className="input" inputMode="decimal" value={amounts.base} onChange={(e) => recalc({ base: e.target.value })} />
        </label>
        <label className="block">
          <span className="label">IVA %</span>
          <select name="ivaRate" className="input" value={v.ivaRate} onChange={(e) => recalc({ ivaRate: Number(e.target.value) })}>
            {[...new Set([...IVA_RATES, v.ivaRate])].map((r) => (
              <option key={r} value={r}>{r} %</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Cuota IVA €</span>
          <input name="ivaAmount" className="input" inputMode="decimal" value={amounts.ivaAmount} onChange={(e) => setAmount("ivaAmount", e.target.value)} />
        </label>
        <label className="block">
          <span className="label">IRPF %</span>
          <select name="irpfRate" className="input" value={v.irpfRate} onChange={(e) => recalc({ irpfRate: Number(e.target.value) })}>
            {[...new Set([...IRPF_RATES, v.irpfRate])].map((r) => (
              <option key={r} value={r}>{r} %</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="label">Retención IRPF €</span>
          <input name="irpfAmount" className="input" inputMode="decimal" value={amounts.irpfAmount} onChange={(e) => setAmount("irpfAmount", e.target.value)} />
        </label>
        <label className="block">
          <span className="label">Total €</span>
          <input name="total" className="input font-bold" inputMode="decimal" value={amounts.total} onChange={(e) => setAmount("total", e.target.value)} />
        </label>
      </div>
      {mismatch && (
        <p className="text-xs text-amber-700 sm:col-span-2">
          Ojo: base + IVA − IRPF = {fmt(check)} €, no coincide con el total. Revisa los importes (puede haber varios tipos de IVA).
        </p>
      )}
      <div className="flex justify-end sm:col-span-2">
        <SubmitButton>Guardar y marcar como revisada</SubmitButton>
      </div>
    </form>
  );
}
