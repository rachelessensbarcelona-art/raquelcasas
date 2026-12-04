"use client";

import { useEffect } from "react";

/* Portada: el scroll mueve un vídeo continuo por la casa, hacia delante y hacia atrás.
   Es el segundo <script> del origen, sobre el DOM que pinta Hero.tsx. La limpieza quita
   escuchas, cuadros, esperas y descargas pendientes, y deja el DOM como llegó del servidor,
   para que el doble montaje de Strict Mode no duplique nada. */

type Tabla = ReadonlyArray<readonly [number, number]>;
type Red = { saveData?: boolean; effectiveType?: string };

/* Qué segundo del vídeo toca en cada punto del scroll (0 = arriba, 1 = final del recorrido) */
const GUION: Tabla = [
  [0, 0], [.10, 0],          /* portada quieta frente a la promoción */
  [.38, 7.98],               /* vuelo sobre el estanque hasta el salón */
  [.50, 7.98],               /* parada: cocina */
  [.60, 13.03],              /* paseo hasta el baño */
  [.70, 13.03],              /* parada: baño */
  [.86, 23.12],              /* vuelta al salón y entrada al dormitorio */
  [1, 23.12],                /* parada: dormitorio */
];
const PARADA_T: ReadonlyArray<number> = [0, 7.98, 13.03, 23.12];   /* segundo de cada foto nítida */
/* Hacia dónde se recorta la imagen en el móvil (0 izquierda, 1 derecha) */
const ENCUADRE: Tabla = [[0, .42], [.30, .5], [.38, .74], [.50, .74], [.60, .62], [.70, .62], [.86, .42], [1, .42]];
const PARADAS: Tabla = [[0, 0], [.38, 1], [.58, 2], [.84, 3]];

function tramo(tabla: Tabla, p: number): number {
  if (p <= tabla[0][0]) return tabla[0][1];
  for (let i = 1; i < tabla.length; i++) {
    if (p <= tabla[i][0]) {
      const a = tabla[i - 1], b = tabla[i], t = (p - a[0]) / ((b[0] - a[0]) || 1);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return tabla[tabla.length - 1][1];
}
function ultimo<T>(tabla: ReadonlyArray<readonly [number, T]>, p: number): T {
  let v = tabla[0][1];
  tabla.forEach((f) => { if (p >= f[0]) v = f[1]; });
  return v;
}

export default function Promocion() {
  useEffect(() => {
    const seccion = document.getElementById("inicio");
    const video = document.getElementById("lienzo");
    const carga = document.getElementById("carga");
    const listaParadas = document.getElementById("paradas");
    const nav = document.getElementById("nav");
    const bucle = document.getElementById("buclePortada");
    if (
      !seccion || !(video instanceof HTMLVideoElement) || !carga || !listaParadas ||
      !nav || !(bucle instanceof HTMLVideoElement)
    ) return;
    /* React no siempre refleja el atributo muted: sin él, el navegador no deja arrancar el vídeo */
    video.muted = true;

    const nitidas = Array.from(seccion.querySelectorAll<HTMLImageElement>(".nitidas img"));
    const capitulos = Array.from(seccion.querySelectorAll<HTMLElement>(".capitulo"));
    const paradas = Array.from(listaParadas.children);
    const movil = window.matchMedia("(max-width: 820px)");
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const red: Red = (navigator as Navigator & { connection?: Red }).connection ?? {};
    /* Con ahorro de datos o red muy lenta no se baja el vídeo: solo las fotos de las paradas */
    const soloFotos = red.saveData === true || /(^|-)2g$/.test(red.effectiveType ?? "");

    const escucha = new AbortController();
    const señal = escucha.signal;
    const esperas = new Set<number>();
    let vivo = true;
    let cuadro = 0;     /* rAF del scroll */
    let giro = 0;       /* rAF del movimiento suave */
    let reposo = 0;
    /* setTimeout que la limpieza puede cancelar */
    const esperar = (fn: () => void, ms: number): number => {
      const id = window.setTimeout(() => { esperas.delete(id); if (vivo) fn(); }, ms);
      esperas.add(id);
      return id;
    };

    /* Estado inicial, para devolverlo en la limpieza */
    const navOculta = nav.classList.contains("oculta");
    const inertInicial = capitulos.map((c) => c.inert);
    const estiloVideo = video.getAttribute("style");
    const estilosNitidas = nitidas.map((im) => im.getAttribute("style"));

    /* ---------- El vídeo: se descarga entero (para poder ir adelante y atrás sin esperas) ---------- */
    let listo = false, pedido = false;
    const empezar = () => {
      if (pedido || soloFotos || !vivo) return;
      pedido = true;
      const url = movil.matches ? "/assets/video/recorrido-movil.mp4" : "/assets/video/recorrido-1080.mp4";
      carga.style.opacity = "1";
      /* El vídeo se carga directamente desde su archivo (la página publicada no admite vídeos guardados en memoria) */
      let intento = 0;
      video.preload = "auto";
      video.addEventListener("progress", () => {
        try {
          if (video.duration) carga.style.width = Math.min(100, video.buffered.end(video.buffered.length - 1) / video.duration * 100) + "%";
        } catch { /* aún no hay tramos descargados */ }
      }, { signal: señal });
      video.addEventListener("loadeddata", () => {
        if (listo || !vivo) return;
        listo = true; carga.style.opacity = "0";
        /* algunos móviles solo permiten mover el vídeo después de arrancarlo una vez */
        const p: Promise<void> | undefined = video.play();
        if (p && typeof p.then === "function") {
          p.then(() => { if (!vivo) return; video.pause(); mover(true); }, () => { if (vivo) mover(true); });
        } else { video.pause(); mover(true); }
      }, { signal: señal });
      video.addEventListener("error", () => {
        if (!vivo) return;
        if (listo || intento >= 1) { carga.style.opacity = "0"; return; }
        intento++;
        esperar(() => { video.src = url + "?r=" + intento; video.load(); }, 1500);
      }, { signal: señal });
      video.src = url; video.load();
    };
    if (typeof window.requestIdleCallback === "function") {
      reposo = window.requestIdleCallback(() => { reposo = 0; empezar(); }, { timeout: 2500 });
    } else esperar(empezar, 1500);

    /* ---------- Mover el vídeo con suavidad hacia el segundo que pide el scroll ---------- */
    let progreso = 0, objetivo = 0, ahora = 0, girando = false;
    /* Arriba del todo, la escena tiene vida aunque no se haga scroll: la niebla se mueve sobre el estanque */
    let bucleListo = false;
    bucle.muted = true;
    bucle.addEventListener("playing", () => { if (!vivo) return; bucleListo = true; aplicar(); }, { signal: señal });
    const bucleSegun = () => {
      const arriba = ahora < .3 && !soloFotos && !reducido;
      if (arriba) {
        if (bucle.paused) {
          const p: Promise<void> | undefined = bucle.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
      } else if (!bucle.paused) bucle.pause();
      bucle.classList.toggle("on", arriba && bucleListo);
    };
    const aplicar = () => {
      if (!vivo) return;
      bucleSegun();
      const foco = tramo(ENCUADRE, progreso), pos = (movil.matches ? foco * 100 : 50) + "% 50%";
      video.style.objectPosition = pos;
      /* fotos nítidas: se ven en las paradas (o siempre la más cercana si el vídeo aún no está) */
      let cercana = 0;
      PARADA_T.forEach((t, k) => { if (Math.abs(t - ahora) < Math.abs(PARADA_T[cercana] - ahora)) cercana = k; });
      nitidas.forEach((im, k) => {
        const d = Math.abs(PARADA_T[k] - ahora);
        let o: number;
        if (!listo) o = k === cercana ? 1 : 0;
        else o = d < .35 ? 1 - d / .35 : 0;
        im.style.opacity = String(o); im.style.objectPosition = pos;
      });
      if (listo && !video.seeking && Math.abs(video.currentTime - ahora) > .02) {
        try { video.currentTime = ahora; } catch { /* el vídeo aún no admite saltos */ }
      }
    };
    function mover(ya: boolean) {
      if (!vivo) return;
      objetivo = tramo(GUION, progreso);
      if (ya || reducido) { ahora = objetivo; aplicar(); return; }
      if (girando) return;
      girando = true;
      const paso = () => {
        giro = 0;
        if (!vivo) return;
        const dif = objetivo - ahora;
        ahora = Math.abs(dif) < .01 ? objetivo : ahora + dif * .18;
        aplicar();
        if (ahora !== objetivo) giro = requestAnimationFrame(paso); else girando = false;
      };
      paso();
      /* por si la pestaña no pinta cuadros, que no se quede a medio camino */
      esperar(() => { if (girando) { girando = false; ahora = objetivo; aplicar(); } }, 1200);
    }
    video.addEventListener("seeked", () => { if (vivo && Math.abs(video.currentTime - ahora) > .02) aplicar(); }, { signal: señal });

    /* ---------- Capítulos, paradas y la voz de Raquel ---------- */
    const actualizar = () => {
      if (!vivo) return;
      const r = seccion.getBoundingClientRect(), recorrible = seccion.offsetHeight - window.innerHeight;
      progreso = Math.max(0, Math.min(1, -r.top / (recorrible || 1)));
      mover(false);
      capitulos.forEach((c) => {
        const d = Number(c.getAttribute("data-desde")), h = Number(c.getAttribute("data-hasta")), m = .025;
        let o: number;
        if (progreso < d - m || progreso > h + m) o = 0;
        else if (progreso < d) o = (progreso - (d - m)) / m;
        else if (progreso > h) o = 1 - (progreso - h) / m;
        else o = 1;
        if (d === 0 && progreso <= h) o = 1;
        c.style.opacity = String(o);
        c.style.transform = reducido ? "none" : "translateY(" + ((1 - o) * 24) + "px)";
        c.classList.toggle("activo", o > .6);
        c.inert = o <= .6;
      });
      const aqui = ultimo(PARADAS, progreso);
      paradas.forEach((li, k) => { li.classList.toggle("aqui", k === aqui); li.classList.toggle("hecha", k < aqui); });
      /* Las pastillas de arriba aparecen al salir del recorrido, o si alguien llega a ellas con el teclado */
      nav.classList.toggle("oculta", r.bottom > 90 && !nav.contains(document.activeElement));
    };
    let pendiente = false;
    const alMover = () => {
      empezar();
      if (pendiente) return;
      pendiente = true;
      cuadro = requestAnimationFrame(() => { pendiente = false; cuadro = 0; actualizar(); });
    };
    window.addEventListener("scroll", alMover, { passive: true, signal: señal });
    window.addEventListener("resize", actualizar, { signal: señal });
    nav.addEventListener("focusin", () => { nav.classList.remove("oculta"); }, { signal: señal });
    nav.addEventListener("focusout", () => { esperar(actualizar, 0); }, { signal: señal });
    if (soloFotos) carga.style.opacity = "0";
    actualizar(); mover(true);
    esperar(actualizar, 300);

    /* ---------- Limpieza: el DOM vuelve a como llegó del servidor ---------- */
    return () => {
      vivo = false;
      escucha.abort();   /* quita todas las escuchas: 'progress', 'loadeddata', 'error', 'seeked', 'playing'... */
      if (cuadro) cancelAnimationFrame(cuadro);
      if (giro) cancelAnimationFrame(giro);
      if (reposo && typeof window.cancelIdleCallback === "function") window.cancelIdleCallback(reposo);
      esperas.forEach((t) => window.clearTimeout(t));
      esperas.clear();

      video.pause();
      video.removeAttribute("src");
      video.load();
      video.preload = "none";
      bucle.pause();
      bucle.classList.remove("on");
      if (estiloVideo === null) video.removeAttribute("style"); else video.setAttribute("style", estiloVideo);
      nitidas.forEach((im, k) => {
        const s = estilosNitidas[k];
        if (s === null) im.removeAttribute("style"); else im.setAttribute("style", s);
      });

      carga.style.removeProperty("width");
      carga.style.removeProperty("opacity");
      capitulos.forEach((c, k) => {
        c.style.removeProperty("opacity");
        c.style.removeProperty("transform");
        c.classList.remove("activo");
        c.inert = inertInicial[k];
      });
      paradas.forEach((li) => { li.classList.remove("aqui", "hecha"); });
      nav.classList.toggle("oculta", navOculta);
    };
  }, []);

  return null;
}
