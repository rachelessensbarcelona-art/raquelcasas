"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, CheckSquare, FolderArchive, Inbox, LayoutGrid, Receipt, Users } from "lucide-react";

export const NAV_ITEMS = [
  { href: "/", label: "Inicio", icon: LayoutGrid },
  { href: "/negocios", label: "Empresas", icon: Briefcase },
  { href: "/leads", label: "Leads web", icon: Inbox },
  { href: "/crm", label: "CRM", icon: Users },
  { href: "/facturas", label: "Facturas", icon: Receipt },
  { href: "/tareas", label: "Tareas", icon: CheckSquare },
  { href: "/gestora", label: "Gestora", icon: FolderArchive },
];

type IsActive = (href: string) => boolean;
type NavProps = { isActive: IsActive };

/**
 * usePathname() necesita un <Suspense> en rutas dinámicas: mientras llega la ruta,
 * se pinta la misma navegación sin elemento activo.
 */
function withPathname(Nav: (props: NavProps) => React.ReactNode) {
  function WithPath() {
    const pathname = usePathname();
    return <Nav isActive={(href) => (href === "/" ? pathname === "/" : pathname.startsWith(href))} />;
  }
  return function NavWithSuspense() {
    return (
      <Suspense fallback={<Nav isActive={() => false} />}>
        <WithPath />
      </Suspense>
    );
  };
}

/** Navegación en píldoras de la barra superior (escritorio). */
export const PillNav = withPathname(function PillNav({ isActive }: NavProps) {
  return (
    <nav className="hidden items-center gap-1 rounded-full bg-white p-1 lg:flex">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-tour={item.href}
          className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-medium transition ${
            isActive(item.href) ? "bg-canvas text-ink" : "text-muted hover:text-ink"
          }`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
});

/** Barra lateral de iconos (escritorio). */
export const IconRail = withPathname(function IconRail({ isActive }: NavProps) {
  return (
    <div className="flex flex-col gap-2">
      {NAV_ITEMS.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-tour={item.href}
          title={item.label}
          aria-label={item.label}
          className={`flex size-10 items-center justify-center rounded-full transition ${
            isActive(item.href) ? "bg-brand-600 text-white" : "text-muted hover:bg-white hover:text-ink"
          }`}
        >
          <item.icon className="size-[18px]" />
        </Link>
      ))}
    </div>
  );
});

/** Barra inferior (móvil). */
export const BottomNav = withPathname(function BottomNav({ isActive }: NavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <div className="grid grid-cols-7">
        {NAV_ITEMS.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            data-tour={item.href}
            className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${
              isActive(item.href) ? "text-brand-600" : "text-muted"
            }`}
          >
            <item.icon className="size-5" />
            {item.label}
          </Link>
        ))}
      </div>
    </nav>
  );
});
