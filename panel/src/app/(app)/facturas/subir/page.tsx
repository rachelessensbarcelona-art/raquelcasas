import { connection } from "next/server";
import { PageHeader } from "@/components/display";
import { aiEnabled } from "@/lib/ai";
import { listBusinesses } from "@/lib/queries";
import { Uploader } from "./uploader";

export default async function SubirPage() {
  await connection();
  const businesses = await listBusinesses();
  return (
    <>
      <PageHeader title="Subir facturas" subtitle="Haz una foto al ticket o sube el PDF; la IA rellena los datos." />
      {!aiEnabled() && (
        <p className="mb-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
          La lectura automática está desactivada (falta <code>ANTHROPIC_API_KEY</code> en <code>.env</code>). Puedes subir igualmente y rellenar los datos a mano.
        </p>
      )}
      <Uploader businesses={businesses.map((b) => ({ id: b.id, name: b.name, color: b.color }))} />
    </>
  );
}
