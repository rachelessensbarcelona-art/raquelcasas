"use client";

import { useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, FileUp, Loader2, TriangleAlert } from "lucide-react";
import { money } from "@/lib/format";

type Item = {
  key: string;
  name: string;
  preview?: string;
  state: "subiendo" | "listo" | "error";
  result?: { id: string; partyName: string | null; total: number; aiError: string | null };
  error?: string;
};

export function Uploader({ businesses }: { businesses: { id: string; name: string; color: string }[] }) {
  const [type, setType] = useState<"gasto" | "ingreso">("gasto");
  const [businessId, setBusinessId] = useState(businesses.length === 1 ? businesses[0].id : "");
  const [items, setItems] = useState<Item[]>([]);

  const update = (key: string, patch: Partial<Item>) =>
    setItems((list) => list.map((it) => (it.key === key ? { ...it, ...patch } : it)));

  async function handleFiles(files: FileList | null) {
    if (!files?.length) return;
    const batch = Array.from(files).map((f) => ({
      file: f,
      item: {
        key: `${Date.now()}-${Math.random()}`,
        name: f.name,
        preview: f.type.startsWith("image/") ? URL.createObjectURL(f) : undefined,
        state: "subiendo" as const,
      },
    }));
    setItems((list) => [...batch.map((b) => b.item), ...list]);
    // De una en una para no saturar la IA y ver el progreso
    for (const { file, item } of batch) {
      const body = new FormData();
      body.set("file", file);
      body.set("type", type);
      body.set("businessId", businessId);
      try {
        const res = await fetch("/api/facturas/upload", { method: "POST", body });
        const json = await res.json();
        if (!res.ok) update(item.key, { state: "error", error: json.error });
        else update(item.key, { state: "listo", result: json });
      } catch {
        update(item.key, { state: "error", error: "Sin conexión" });
      }
    }
  }

  const done = items.filter((i) => i.state === "listo");
  const busy = items.some((i) => i.state === "subiendo");

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[380px_1fr]">
      <div className="card h-fit space-y-5">
        <div>
          <span className="label">¿Qué vas a subir?</span>
          <div className="grid grid-cols-2 gap-1 rounded-full bg-canvas p-1">
            {(["gasto", "ingreso"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`rounded-full py-2 text-sm font-semibold ${type === t ? "bg-brand-600 text-white" : "text-muted"}`}
              >
                {t === "gasto" ? "Gastos / tickets" : "Facturas emitidas"}
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="label">Empresa</span>
          <select className="input" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
            <option value="">Sin empresa (la asigno luego)</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </label>
        <div className="grid gap-2">
          <label className="btn-primary cursor-pointer py-4 text-base">
            <Camera className="size-5" /> Hacer foto
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
          </label>
          <label className="btn-secondary cursor-pointer py-3">
            <FileUp className="size-4" /> Elegir fotos o PDFs
            <input type="file" accept="image/*,application/pdf" multiple className="sr-only" onChange={(e) => { handleFiles(e.target.files); e.target.value = ""; }} />
          </label>
        </div>
        <p className="text-xs text-muted">
          Consejo: haz la foto con buena luz y el ticket entero. La IA lee fecha, proveedor, NIF, base, IVA y total; después solo tienes que revisar.
        </p>
      </div>

      <div className="card">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-bold">Subidas de esta sesión</h2>
          {done.length > 0 && !busy && (
            <Link href={`/facturas/${done[done.length - 1].result!.id}`} className="btn-primary py-1.5">
              Revisar {done.length} factura{done.length > 1 ? "s" : ""}
            </Link>
          )}
        </div>
        {items.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">Aún no has subido nada.</p>
        ) : (
          <ul className="divide-y divide-line">
            {items.map((it) => (
              <li key={it.key} className="flex items-center gap-3 py-3">
                {it.preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={it.preview} alt="" className="size-12 rounded-xl object-cover" />
                ) : (
                  <span className="flex size-12 items-center justify-center rounded-xl bg-canvas text-xs font-bold text-muted">PDF</span>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{it.result?.partyName ?? it.name}</p>
                  <p className="truncate text-xs text-muted">
                    {it.state === "subiendo" && "Subiendo y leyendo con IA…"}
                    {it.state === "listo" && (it.result?.aiError ?? `Total ${money(it.result!.total)}`)}
                    {it.state === "error" && <span className="text-rose-600">{it.error}</span>}
                  </p>
                </div>
                {it.state === "subiendo" && <Loader2 className="size-5 animate-spin text-brand-600" />}
                {it.state === "listo" &&
                  (it.result?.aiError ? <TriangleAlert className="size-5 text-amber-500" /> : <CheckCircle2 className="size-5 text-brand-600" />)}
                {it.state === "listo" && (
                  <Link href={`/facturas/${it.result!.id}`} className="btn-ghost py-1 text-xs">Revisar</Link>
                )}
                {it.state === "error" && <TriangleAlert className="size-5 text-rose-600" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
