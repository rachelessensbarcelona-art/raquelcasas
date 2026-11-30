"use client";

import { useActionState } from "react";
import { Leaf } from "lucide-react";
import { login } from "./actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <form action={action} className="card w-full max-w-sm space-y-5 p-8">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-full bg-ink text-white">
            <Leaf className="size-5" />
          </span>
          <div>
            <p className="font-titular text-lg">Panel de Raquel</p>
            <p className="text-xs text-muted">Acceso de administración</p>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">Contraseña de administración</label>
          <input id="password" name="password" type="password" autoComplete="current-password" className="input" autoFocus required />
        </div>
        {error && <p className="text-sm text-rose-600">{error}</p>}
        <button className="btn-primary w-full" disabled={pending}>
          {pending ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
