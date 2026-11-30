import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/display";
import { listBusinesses } from "@/lib/queries";
import { ImportWizard } from "./import-wizard";

export default async function ImportarPage({ searchParams }: PageProps<"/crm/importar">) {
  await connection();
  const sp = await searchParams;
  const businesses = await listBusinesses();
  return (
    <>
      <Link href="/crm" className="btn-ghost -ml-3 mb-2">
        <ArrowLeft className="size-4" /> CRM
      </Link>
      <PageHeader title="Importar base de datos" subtitle="Sube el Excel, CSV o PDF de cualquiera de tus CRM y vincúlalo a una empresa." />
      <ImportWizard
        businesses={businesses.map((b) => ({ id: b.id, name: b.name }))}
        defaultBusinessId={typeof sp.negocio === "string" ? sp.negocio : ""}
      />
    </>
  );
}
