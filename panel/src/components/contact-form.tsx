import { CONTACT_STATUSES } from "@/lib/constants";
import { SubmitButton } from "./ui";

type Defaults = {
  name?: string;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  notes?: string | null;
  status?: string;
  businessId?: string | null;
};

export function ContactForm({
  action,
  businesses,
  defaults = {},
}: {
  action: (formData: FormData) => Promise<void>;
  businesses: { id: string; name: string }[];
  defaults?: Defaults;
}) {
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <label className="block sm:col-span-2">
        <span className="label">Nombre *</span>
        <input name="name" className="input" required defaultValue={defaults.name} />
      </label>
      <label className="block">
        <span className="label">Email</span>
        <input name="email" type="email" className="input" defaultValue={defaults.email ?? ""} />
      </label>
      <label className="block">
        <span className="label">Teléfono</span>
        <input name="phone" type="tel" className="input" defaultValue={defaults.phone ?? ""} />
      </label>
      <label className="block">
        <span className="label">Empresa</span>
        <input name="company" className="input" defaultValue={defaults.company ?? ""} />
      </label>
      <label className="block">
        <span className="label">Estado</span>
        <select name="status" className="input" defaultValue={defaults.status ?? "nuevo"}>
          {CONTACT_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="label">Empresa</span>
        <select name="businessId" className="input" defaultValue={defaults.businessId ?? ""}>
          <option value="">Sin empresa</option>
          {businesses.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name}
            </option>
          ))}
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="label">Notas</span>
        <textarea name="notes" rows={3} className="input" defaultValue={defaults.notes ?? ""} />
      </label>
      <div className="flex justify-end sm:col-span-2">
        <SubmitButton>Guardar contacto</SubmitButton>
      </div>
    </form>
  );
}
