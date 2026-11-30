"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { CONTACT_FIELDS, guessMapping, type Mapping } from "@/lib/contact-import";

type Table = { headers: string[]; rows: string[][] };

export function ImportWizard({
  businesses,
  defaultBusinessId,
}: {
  businesses: { id: string; name: string }[];
  defaultBusinessId: string;
}) {
  const router = useRouter();
  const [businessId, setBusinessId] = useState(defaultBusinessId);
  const [file, setFile] = useState<File | null>(null);
  const [listName, setListName] = useState("");
  const [table, setTable] = useState<Table | null>(null);
  const [mapping, setMapping] = useState<Mapping>({});
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [busy, setBusy] = useState<"" | "parse" | "import">("");
  const [error, setError] = useState("");

  async function analyze(f: File) {
    setFile(f);
    setListName(f.name.replace(/\.[^.]+$/, ""));
    setError("");
    setTable(null);
    setBusy("parse");
    const body = new FormData();
    body.set("file", f);
    const res = await fetch("/api/crm/parse", { method: "POST", body });
    const json = await res.json();
    setBusy("");
    if (!res.ok) return setError(json.error ?? "No se ha podido leer el archivo");
    if (!json.rows.length) return setError("No se han encontrado filas con datos.");
    setTable(json);
    setMapping(guessMapping(json.headers));
  }

  async function runImport() {
    if (!table || !file) return;
    setBusy("import");
    setError("");
    const res = await fetch("/api/crm/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listName: listName || file.name,
        source: file.name,
        businessId: businessId || null,
        headers: table.headers,
        rows: table.rows,
        mapping,
        skipDuplicates,
      }),
    });
    const json = await res.json();
    setBusy("");
    if (!res.ok) return setError(json.error ?? "Error al importar");
    router.push(`/crm?lista=${json.listId}&importados=${json.imported}&omitidos=${json.skipped}`);
  }

  const preview = table?.rows.slice(0, 5) ?? [];

  return (
    <div className="space-y-4">
      <div className="card grid gap-4 md:grid-cols-2">
        <label className="block">
          <span className="label">1. Empresa a la que pertenece</span>
          <select className="input" value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
            <option value="">Sin empresa</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span className="label">2. Archivo (Excel .xlsx, CSV o PDF)</span>
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-dashed border-brand-300 bg-brand-50 px-4 py-2.5 text-sm font-medium text-brand-800 hover:bg-brand-100">
            {busy === "parse" ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
            <span className="truncate">{busy === "parse" ? "Leyendo archivo…" : file ? file.name : "Elegir archivo"}</span>
            <input
              type="file"
              accept=".xlsx,.csv,.txt,.pdf"
              className="sr-only"
              onChange={(e) => e.target.files?.[0] && analyze(e.target.files[0])}
            />
          </label>
          <p className="mt-1 text-xs text-muted">Los PDF se leen con IA y pueden tardar un poco.</p>
        </div>
      </div>

      {error && <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}

      {table && (
        <>
          <div className="card space-y-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="size-5 text-brand-600" />
              <h2 className="font-bold">3. Relaciona las columnas</h2>
              <span className="text-xs text-muted">{table.rows.length} filas encontradas</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CONTACT_FIELDS.map((f) => (
                <div key={f.key}>
                  <label className="label">
                    {f.label} {"required" in f && <span className="text-rose-600">*</span>}
                  </label>
                  <select
                    className="input"
                    value={mapping[f.key] ?? ""}
                    onChange={(e) =>
                      setMapping((m) => {
                        const next = { ...m };
                        if (e.target.value === "") delete next[f.key];
                        else next[f.key] = Number(e.target.value);
                        return next;
                      })
                    }
                  >
                    <option value="">— No importar —</option>
                    {table.headers.map((h, i) => (
                      <option key={i} value={i}>
                        {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted">Las columnas que no relaciones se guardan igualmente como datos adicionales del contacto.</p>
          </div>

          <div className="card overflow-x-auto">
            <h2 className="mb-3 font-bold">Vista previa</h2>
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr>
                  {table.headers.map((h, i) => (
                    <th key={i} className="table-head border-b border-line px-2 py-2">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {preview.map((r, i) => (
                  <tr key={i} className="border-b border-line last:border-0">
                    {r.map((c, j) => (
                      <td key={j} className="max-w-48 truncate px-2 py-2">
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="card flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="block flex-1">
              <span className="label">4. Nombre de esta base de datos</span>
              <input className="input" value={listName} onChange={(e) => setListName(e.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={skipDuplicates} onChange={(e) => setSkipDuplicates(e.target.checked)} className="accent-brand-600" />
              Omitir duplicados (mismo email o teléfono)
            </label>
            <button className="btn-primary" disabled={busy !== "" || mapping.name === undefined} onClick={runImport}>
              {busy === "import" ? <Loader2 className="size-4 animate-spin" /> : null}
              Importar {table.rows.length} contactos
            </button>
          </div>
        </>
      )}
    </div>
  );
}
