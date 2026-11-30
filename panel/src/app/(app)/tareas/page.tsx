import Link from "next/link";
import { connection } from "next/server";
import { CheckSquare } from "lucide-react";
import { CardTitle, EmptyState, PageHeader } from "@/components/display";
import { TaskForm, TaskList } from "@/components/tasks";
import { db } from "@/lib/db";
import { listBusinesses } from "@/lib/queries";

export default async function TareasPage({ searchParams }: PageProps<"/tareas">) {
  await connection();
  const sp = await searchParams;
  const negocio = typeof sp.negocio === "string" ? sp.negocio : "";
  const ver = sp.ver === "hechas" ? "hechas" : "pendientes";

  const [businesses, tasks] = await Promise.all([
    listBusinesses(),
    db.task.findMany({
      where: { done: ver === "hechas", ...(negocio ? { businessId: negocio } : {}) },
      include: { business: true },
      orderBy: ver === "hechas" ? { createdAt: "desc" } : [{ dueDate: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }],
    }),
  ]);

  const link = (patch: Record<string, string>) => {
    const p = new URLSearchParams({ ...(negocio ? { negocio } : {}), ver, ...patch });
    for (const [k, v] of [...p]) if (!v) p.delete(k);
    return `/tareas?${p}`;
  };
  const pill = (active: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-brand-600 text-white" : "bg-white text-muted hover:text-ink"}`;

  return (
    <>
      <PageHeader title="Tareas" subtitle="Todos tus pendientes, por empresa" />
      <div className="card mb-4">
        <TaskForm businesses={businesses} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href={link({ ver: "pendientes" })} className={pill(ver === "pendientes")}>Pendientes</Link>
        <Link href={link({ ver: "hechas" })} className={pill(ver === "hechas")}>Completadas</Link>
        <span className="mx-1 w-px bg-line" />
        <Link href={link({ negocio: "" })} className={pill(!negocio)}>Todos</Link>
        {businesses.map((b) => (
          <Link key={b.id} href={link({ negocio: b.id })} className={pill(negocio === b.id)}>
            {b.name}
          </Link>
        ))}
      </div>
      <div className="card">
        <CardTitle title={ver === "hechas" ? "Completadas" : "Pendientes"} subtitle={`${tasks.length} tareas`} />
        {tasks.length === 0 ? (
          <EmptyState icon={<CheckSquare className="size-5" />} title={ver === "hechas" ? "Nada completado aún" : "¡Todo al día!"} />
        ) : (
          <TaskList tasks={tasks} />
        )}
      </div>
    </>
  );
}
