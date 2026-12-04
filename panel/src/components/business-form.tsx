import { BUSINESS_COLORS } from "@/lib/constants";
import { SubmitButton } from "./ui";

export function BusinessForm({
  action,
  defaults,
}: {
  action: (formData: FormData) => Promise<void>;
  defaults?: { name: string; color: string; description: string | null };
}) {
  const color = defaults?.color ?? BUSINESS_COLORS[0];
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="b-name">Nombre de la empresa</label>
        <input id="b-name" name="name" className="input" defaultValue={defaults?.name} required autoFocus />
      </div>
      <div>
        <span className="label">Color</span>
        <div className="flex flex-wrap gap-2">
          {BUSINESS_COLORS.map((c) => (
            <label key={c} className="cursor-pointer">
              <input type="radio" name="color" value={c} defaultChecked={c === color} className="peer sr-only" />
              <span
                className="block size-8 rounded-full ring-offset-2 peer-checked:ring-2 peer-checked:ring-ink"
                style={{ backgroundColor: c }}
              />
            </label>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="b-desc">Descripción</label>
        <textarea id="b-desc" name="description" rows={3} className="input" defaultValue={defaults?.description ?? ""} />
      </div>
      <div className="flex justify-end">
        <SubmitButton>Guardar</SubmitButton>
      </div>
    </form>
  );
}
