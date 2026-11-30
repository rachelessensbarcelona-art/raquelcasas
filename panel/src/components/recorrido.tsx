"use client";

import { useCallback, useEffect, useLayoutEffect, useState } from "react";
import { Compass, X } from "lucide-react";

/**
 * Recorrido guiado por el panel. Se abre solo la primera vez y después desde el botón "Recorrido".
 * Cada paso señala un elemento con data-tour="…" (el primero visible: escritorio o móvil).
 */
type Paso = { tour?: string; titulo: string; texto: string };

const PASOS: Paso[] = [
  {
    titulo: "Bienvenida a tu panel",
    texto: "Aquí tienes todas tus empresas en un sitio: las personas que te escriben desde la web, tus contactos, tus facturas y lo que tienes pendiente. Te lo enseño en un minuto.",
  },
  { tour: "/", titulo: "Inicio", texto: "El resumen del día: beneficio del trimestre, impuestos aproximados, tareas y avisos de lo que necesita tu atención." },
  {
    tour: "/leads",
    titulo: "Leads de la web",
    texto: "Cuando un constructor, promotor o inversor rellena el formulario de raquelrodriguez.es, aparece aquí al momento. Llámale o escríbele por WhatsApp con un toque y marca en qué punto está.",
  },
  { tour: "/crm", titulo: "CRM", texto: "Todos tus contactos. Desde la ficha de un lead puedes pasarlo aquí cuando avance. También puedes importar listas en Excel o PDF." },
  { tour: "/negocios", titulo: "Empresas", texto: "Cada empresa con sus contactos, objetivos del mes y facturas por separado." },
  { tour: "subir", titulo: "Subir una factura", texto: "Haz una foto al ticket o sube el PDF. El panel lee la fecha, el proveedor y los importes, y tú solo lo revisas." },
  { tour: "/tareas", titulo: "Tareas", texto: "Lo pendiente, con prioridad y fecha. Cada lead nuevo crea solo la tarea de llamarle al día siguiente." },
  { tour: "/gestora", titulo: "Gestora", texto: "Elige el trimestre y descarga en un clic el PDF y el Excel para tu gestoría." },
  { titulo: "Listo", texto: "Puedes repetir este recorrido cuando quieras con el botón de la brújula, arriba a la derecha." },
];

const CLAVE = "rr_recorrido_visto_v1";
const EVENTO = "rr-recorrido";

function visible(el: Element) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden";
}

function objetivo(tour?: string) {
  if (!tour) return null;
  return [...document.querySelectorAll(`[data-tour="${CSS.escape(tour)}"]`)].find(visible) ?? null;
}

export function RecorridoBoton() {
  return (
    <button
      type="button"
      className="icon-btn"
      title="Ver el recorrido por el panel"
      aria-label="Ver el recorrido por el panel"
      onClick={() => window.dispatchEvent(new Event(EVENTO))}
    >
      <Compass className="size-4" />
    </button>
  );
}

export function Recorrido() {
  const [abierto, setAbierto] = useState(false);
  const [i, setI] = useState(0);
  const [caja, setCaja] = useState<DOMRect | null>(null);

  const abrir = useCallback(() => {
    setI(0);
    setAbierto(true);
  }, []);

  const cerrar = useCallback(() => {
    setAbierto(false);
    try {
      localStorage.setItem(CLAVE, "1");
    } catch {}
  }, []);

  // Primera visita: se abre solo. Después, desde el botón.
  useEffect(() => {
    let visto = false;
    try {
      visto = localStorage.getItem(CLAVE) === "1";
    } catch {}
    const t = visto ? undefined : setTimeout(abrir, 700);
    window.addEventListener(EVENTO, abrir);
    return () => {
      clearTimeout(t);
      window.removeEventListener(EVENTO, abrir);
    };
  }, [abrir]);

  const paso = PASOS[i];

  const medir = useCallback(() => {
    const el = objetivo(paso?.tour);
    setCaja(el ? el.getBoundingClientRect() : null);
  }, [paso]);

  useLayoutEffect(() => {
    if (!abierto) return;
    const el = objetivo(paso?.tour);
    if (el) el.scrollIntoView({ block: "nearest", behavior: "smooth" });
    medir();
    const t = setTimeout(medir, 350);
    window.addEventListener("resize", medir);
    window.addEventListener("scroll", medir, { passive: true });
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", medir);
      window.removeEventListener("scroll", medir);
    };
  }, [abierto, paso, medir]);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
      if (e.key === "ArrowRight") setI((x) => Math.min(PASOS.length - 1, x + 1));
      if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [abierto, cerrar]);

  if (!abierto || !paso) return null;

  const ultimo = i === PASOS.length - 1;
  const pad = 8;
  const hueco = caja
    ? { left: caja.left - pad, top: caja.top - pad, width: caja.width + pad * 2, height: caja.height + pad * 2 }
    : null;

  // La tarjeta va debajo del elemento si cabe; si no, encima. En móvil, abajo del todo.
  const ancho = 340;
  let tarjeta: React.CSSProperties;
  if (!hueco) {
    tarjeta = { left: "50%", top: "50%", transform: "translate(-50%, -50%)", width: `min(${ancho}px, calc(100vw - 32px))` };
  } else {
    const abajo = hueco.top + hueco.height + 14;
    const cabeAbajo = abajo + 220 < window.innerHeight;
    const left = Math.min(Math.max(16, hueco.left + hueco.width / 2 - ancho / 2), window.innerWidth - ancho - 16);
    tarjeta =
      window.innerWidth < 640
        ? { left: 16, right: 16, ...(hueco.top > window.innerHeight / 2 ? { top: 16 + Number(0) } : { bottom: 96 }) }
        : { left: Math.max(16, left), width: ancho, ...(cabeAbajo ? { top: abajo } : { top: Math.max(16, hueco.top - 14 - 210) }) };
  }

  return (
    <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="recorrido-titulo">
      {/* Velo con hueco sobre el elemento señalado */}
      {hueco ? (
        <div
          className="pointer-events-none fixed rounded-2xl ring-2 ring-brand-400 transition-all duration-300 motion-reduce:transition-none"
          style={{ ...hueco, boxShadow: "0 0 0 9999px rgba(19,21,21,0.55)" }}
        />
      ) : (
        <div className="fixed inset-0 bg-ink/55" />
      )}
      <div className="fixed inset-0" onClick={cerrar} aria-hidden="true" />

      <div className="fixed rounded-card bg-white p-5 shadow-2xl transition-all duration-300 motion-reduce:transition-none" style={tarjeta}>
        <div className="mb-2 flex items-start justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-700">
            Paso {i + 1} de {PASOS.length}
          </p>
          <button type="button" onClick={cerrar} className="icon-btn -mr-1 -mt-1 size-8" aria-label="Cerrar recorrido">
            <X className="size-4" />
          </button>
        </div>
        <h2 id="recorrido-titulo" className="text-xl">{paso.titulo}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{paso.texto}</p>
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden="true">
            {PASOS.map((_, n) => (
              <span key={n} className={`h-1.5 rounded-full transition-all ${n === i ? "w-5 bg-brand-600" : "w-1.5 bg-line"}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {i > 0 && (
              <button type="button" className="btn-ghost py-1.5" onClick={() => setI(i - 1)}>
                Atrás
              </button>
            )}
            <button type="button" className="btn-primary py-1.5" onClick={() => (ultimo ? cerrar() : setI(i + 1))} autoFocus>
              {ultimo ? "Empezar" : i === 0 ? "Enséñamelo" : "Siguiente"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
