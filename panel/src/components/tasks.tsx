import { Trash2 } from "lucide-react";
import { createTask, deleteTask, toggleTask } from "@/app/(app)/tareas/actions";
import { PRIORITIES, priorityMeta } from "@/lib/constants";
import { date } from "@/lib/format";
import { BusinessTag } from "./display";
import { AutoSubmitCheckbox, SubmitButton } from "./ui";

type TaskRow = {
  id: string;
  title: string;
  done: boolean;
  priority: string;
  dueDate: Date | null;
  business?: { name: string; color: string } | null;
};

export function TaskList({ tasks, showBusiness = true }: { tasks: TaskRow[]; showBusiness?: boolean }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return (
    <ul className="divide-y divide-line">
      {tasks.map((t) => {
        const p = priorityMeta(t.priority);
        const overdue = !t.done && t.dueDate && t.dueDate < today;
        return (
          <li key={t.id} className="group flex items-center gap-3 py-2.5">
            <form action={toggleTask.bind(null, t.id, !t.done)}>
              <AutoSubmitCheckbox
                checked={t.done}
                aria-label="Completar tarea"
                className="size-5 cursor-pointer rounded-md accent-brand-600"
              />
            </form>
            <div className="min-w-0 flex-1">
              <p className={`truncate text-sm font-medium ${t.done ? "text-muted line-through" : ""}`}>{t.title}</p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                {showBusiness && <BusinessTag business={t.business} />}
                {t.dueDate && (
                  <span className={`text-xs ${overdue ? "font-semibold text-rose-600" : "text-muted"}`}>
                    {overdue ? "Vencida · " : ""}
                    {date(t.dueDate)}
                  </span>
                )}
              </div>
            </div>
            {!t.done && <span className={`chip ${p.tone}`}>{p.label}</span>}
            <form action={deleteTask.bind(null, t.id)}>
              <button className="icon-btn size-8 border-0 opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Borrar tarea">
                <Trash2 className="size-4" />
              </button>
            </form>
          </li>
        );
      })}
    </ul>
  );
}

export function TaskForm({
  businesses,
  businessId,
}: {
  businesses?: { id: string; name: string }[];
  businessId?: string;
}) {
  return (
    <form action={createTask} className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
      <input name="title" placeholder="Nueva tarea…" className="input sm:min-w-56 sm:flex-1" required />
      {businessId ? (
        <input type="hidden" name="businessId" value={businessId} />
      ) : (
        businesses && (
          <select name="businessId" className="input sm:w-44" defaultValue="">
            <option value="">Sin empresa</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        )
      )}
      <select name="priority" className="input sm:w-28" defaultValue="media">
        {PRIORITIES.map((p) => (
          <option key={p.value} value={p.value}>
            {p.label}
          </option>
        ))}
      </select>
      <input type="date" name="dueDate" className="input sm:w-40" aria-label="Fecha límite" />
      <SubmitButton pendingText="Añadiendo…">Añadir</SubmitButton>
    </form>
  );
}
