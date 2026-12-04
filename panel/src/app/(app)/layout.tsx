import Link from "next/link";
import { Camera, Leaf, LogOut } from "lucide-react";
import { Recorrido, RecorridoBoton } from "@/components/recorrido";
import { BottomNav, IconRail, PillNav } from "@/components/nav";
import { logout } from "../login/actions";

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="mx-auto flex min-h-screen max-w-[1500px] gap-4 p-3 sm:p-5">
      {/* Barra lateral de iconos */}
      <aside className="sticky top-5 hidden h-[calc(100vh-2.5rem)] w-12 flex-col items-center justify-between py-20 md:flex">
        <IconRail />
        <form action={logout}>
          <button className="flex size-10 items-center justify-center rounded-full text-muted hover:bg-white hover:text-ink" title="Salir">
            <LogOut className="size-[18px]" />
          </button>
        </form>
      </aside>

      <div className="min-w-0 flex-1 pb-24 md:pb-6">
        {/* Barra superior */}
        <header className="mb-6 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex size-9 items-center justify-center rounded-full bg-ink text-white">
              <Leaf className="size-4" />
            </span>
            <span className="font-bold">Raquel Rodríguez</span>
          </Link>
          <PillNav />
          <div className="flex items-center gap-2">
            <RecorridoBoton />
            <Link href="/facturas/subir" data-tour="subir" className="btn-primary hidden sm:inline-flex">
              <Camera className="size-4" /> Subir factura
            </Link>
            <Link href="/facturas/subir" data-tour="subir" className="icon-btn sm:hidden" aria-label="Subir factura">
              <Camera className="size-4" />
            </Link>
            <span className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-xs font-bold text-brand-800">
              RR
            </span>
          </div>
        </header>

        {children}
      </div>
      <BottomNav />
      <Recorrido />
    </div>
  );
}
