"use client";

import { useEffect } from "react";

/* Toda la lógica del <script> original, sobre el DOM que llega del servidor.
   La limpieza deja el DOM como estaba para que el doble montaje de Strict Mode no duplique nada. */
export default function Interacciones() {
  useEffect(() => {
    const raiz = document.documentElement;
    const nav = document.getElementById("nav");
    const fila = document.getElementById("navFila");
    const ham = document.getElementById("ham");
    const panel = document.getElementById("panelMenu");
    const velo = document.getElementById("veloMenu");
    const pista = document.getElementById("cintaPista");
    const form = document.getElementById("formContacto");
    const aviso = document.getElementById("aviso");
    const videoGana = document.getElementById("ganaVideo");
    const ganaVideo = videoGana instanceof HTMLVideoElement ? videoGana : null;
    const fNombre = document.getElementById("fNombre");
    const fTelefono = document.getElementById("fTelefono");
    if (
      !nav || !fila || !ham || !panel || !velo || !form || !aviso ||
      !(fNombre instanceof HTMLInputElement) || !(fTelefono instanceof HTMLInputElement)
    ) return;

    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hayObservador = "IntersectionObserver" in window;
    const escucha = new AbortController();
    const señal = escucha.signal;
    const observadores: IntersectionObserver[] = [];
    const esperas: number[] = [];
    const cuadros = new Set<number>();
    let vivo = true;

    raiz.classList.add("js");

    /* ---------- Aparición: hero al cargar, el resto al entrar en pantalla ---------- */
    const revelables = Array.from(document.querySelectorAll<HTMLElement>(".revela"));
    const mostrar = (el: Element) => { el.classList.add("visto"); };
    if (reducido || !hayObservador) {
      revelables.forEach(mostrar);
    } else {
      const ojo = new IntersectionObserver((entradas) => {
        entradas.forEach((en) => { if (en.isIntersecting) { ojo.unobserve(en.target); mostrar(en.target); } });
      }, { rootMargin: "0px 0px -100px 0px" });
      observadores.push(ojo);
      revelables.forEach((el) => ojo.observe(el));
      /* Por si la pestaña está en segundo plano y el observador tarda */
      esperas.push(window.setTimeout(() => {
        document.querySelectorAll(".hero .revela").forEach(mostrar);
      }, 1200));
    }

    /* ---------- Vídeos ---------- */
    const reproducir = (video: HTMLVideoElement) => {
      const p = video.play();
      if (p && typeof p.catch === "function") p.catch(() => {});
    };
    if (!ganaVideo) {
      /* El vídeo de «Qué ganas tú» no lleva id="ganaVideo": tiene controles y no se reproduce solo, como en el origen. */
    } else if (reducido) {
      ganaVideo.pause();
    } else {
      ganaVideo.muted = true;
      if (hayObservador) {
        const ojoVideo = new IntersectionObserver((entradas) => {
          const en = entradas[0];
          if (en.isIntersecting) reproducir(ganaVideo);
          else ganaVideo.pause();
        }, { threshold: 0.25 });
        observadores.push(ojoVideo);
        ojoVideo.observe(ganaVideo);
      }
    }

    /* ---------- Navegación: las tres pastillas se juntan al bajar ---------- */
    const medirHueco = () => {
      if (!vivo) return;
      let total = 0;
      Array.from(fila.children).forEach((h) => { total += (h as HTMLElement).offsetWidth; });
      const hueco = Math.max(12, (fila.clientWidth - total) / 2);
      fila.style.setProperty("--hueco", hueco + "px");
    };
    const alMover = () => { nav.classList.toggle("junta", window.scrollY > 50); };
    window.addEventListener("scroll", alMover, { passive: true, signal: señal });
    window.addEventListener("resize", medirHueco, { signal: señal });
    medirHueco(); alMover();
    if (document.fonts && document.fonts.ready) void document.fonts.ready.then(medirHueco);

    /* ---------- Menú móvil ---------- */
    const fondo = Array.from(document.querySelectorAll<HTMLElement>("#inicio,main,footer"));
    let cierre = 0;
    let abierto = false;
    const ponerMenu = (si: boolean) => {
      if (si === abierto) return;
      abierto = si;
      window.clearTimeout(cierre);
      if (si) {
        panel.hidden = false; velo.hidden = false;
        void panel.offsetWidth;
        panel.classList.add("abierto"); velo.classList.add("abierto");
      } else {
        const dentro = panel.contains(document.activeElement);
        panel.classList.remove("abierto"); velo.classList.remove("abierto");
        cierre = window.setTimeout(() => { panel.hidden = true; velo.hidden = true; }, reducido ? 0 : 450);
        if (dentro) ham.focus();
      }
      document.body.style.overflow = si ? "hidden" : "";
      fondo.forEach((n) => { n.inert = si; });
      ham.classList.toggle("abierto", si);
      ham.setAttribute("aria-expanded", si ? "true" : "false");
      ham.setAttribute("aria-label", si ? "Cerrar menú" : "Abrir menú");
    };
    ham.addEventListener("click", () => ponerMenu(!abierto), { signal: señal });
    velo.addEventListener("click", () => ponerMenu(false), { signal: señal });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") ponerMenu(false); }, { signal: señal });
    window.addEventListener("resize", () => { if (window.innerWidth >= 1024) ponerMenu(false); }, { signal: señal });

    /* ---------- Enlaces internos ---------- */
    const conTabindex = new Set<HTMLElement>();
    document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
      a.addEventListener("click", (e) => {
        const destino = document.getElementById((a.getAttribute("href") ?? "").slice(1));
        if (!destino) return;
        e.preventDefault(); ponerMenu(false);
        const y = destino.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: y, behavior: reducido ? "auto" : "smooth" });
        if (!destino.hasAttribute("tabindex")) conTabindex.add(destino);
        destino.setAttribute("tabindex", "-1"); destino.focus({ preventScroll: true });
      }, { signal: señal });
    });

    /* ---------- Tarjetas: se triplican para que la cinta no tenga corte ---------- */
    const originales = pista ? Array.from(pista.children) : [];
    const copias: Element[] = [];
    if (pista) for (let v = 0; v < 2; v++) {
      originales.forEach((t) => {
        const copia = t.cloneNode(true) as Element;
        copia.setAttribute("aria-hidden", "true");
        pista.appendChild(copia);
        copias.push(copia);
      });
    }

    /* ---------- Cifras que cuentan ---------- */
    const cifras = Array.from(document.querySelectorAll<HTMLElement>("[data-fin]"));
    const textoCifras = cifras.map((c) => c.textContent);
    const contar = (el: Element) => {
      const fin = Number(el.getAttribute("data-fin"));
      if (!fin || reducido) { el.textContent = String(fin); return; }
      let t0: number | null = null;
      let cuadro = 0;
      const paso = (ts: number) => {
        cuadros.delete(cuadro);
        if (t0 === null) t0 = ts;
        const p = Math.min(1, (ts - t0) / 1000), suavizado = 1 - Math.pow(1 - p, 3);
        el.textContent = String(Math.round(suavizado * fin));
        if (p < 1) { cuadro = requestAnimationFrame(paso); cuadros.add(cuadro); }
      };
      cuadro = requestAnimationFrame(paso); cuadros.add(cuadro);
    };
    if (hayObservador) {
      const visto = new IntersectionObserver((entradas) => {
        entradas.forEach((en) => { if (en.isIntersecting) { visto.unobserve(en.target); contar(en.target); } });
      }, { rootMargin: "0px 0px -100px 0px" });
      observadores.push(visto);
      cifras.forEach((c) => visto.observe(c));
    }

    /* ---------- Formulario: envía la solicitud al panel de Raquel (app.raquelrodriguez.es) ---------- */
    const LEADS_URL = process.env.NEXT_PUBLIC_LEADS_URL || "https://app.raquelrodriguez.es/api/leads";
    const fConsiente = document.getElementById("fConsiente") as HTMLInputElement | null;
    const fPerfil = document.getElementById("fPerfil") as HTMLSelectElement | null;
    const fViviendas = document.getElementById("fViviendas") as HTMLInputElement | null;
    const fWeb = document.getElementById("fWeb") as HTMLInputElement | null;
    const boton = form.querySelector<HTMLButtonElement>(".enviar");
    const linkedin = () => {
      const a = document.createElement("a");
      a.href = "https://www.linkedin.com/in/raquel-rodr%C3%ADguez-gil-b43346195";
      a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = "LinkedIn";
      return a;
    };
    const utm = (k: string) => new URLSearchParams(location.search).get(k) || "";
    [fNombre, fTelefono].forEach((campo) => {
      campo.addEventListener("input", () => { campo.removeAttribute("aria-invalid"); }, { signal: señal });
    });
    fConsiente?.addEventListener("change", () => { fConsiente.closest(".consiente")?.removeAttribute("aria-invalid"); }, { signal: señal });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      aviso.className = "aviso";
      const nombre = fNombre.value.trim(), tel = fTelefono.value.trim();
      if (!nombre || !tel) {
        const falta = !nombre ? fNombre : fTelefono;
        falta.setAttribute("aria-invalid", "true"); falta.focus();
        aviso.textContent = "Falta tu nombre o tu teléfono.";
        return;
      }
      if (tel.replace(/\D/g, "").length < 9) {
        fTelefono.setAttribute("aria-invalid", "true"); fTelefono.focus();
        aviso.textContent = "Revisa el teléfono: faltan números.";
        return;
      }
      if (fConsiente && !fConsiente.checked) {
        fConsiente.closest(".consiente")?.setAttribute("aria-invalid", "true"); fConsiente.focus();
        aviso.textContent = "Marca la casilla para que Raquel pueda llamarte.";
        return;
      }
      if (boton) { boton.disabled = true; boton.textContent = "Enviando…"; }
      const datos = {
        nombre, telefono: tel, perfil: fPerfil?.value ?? "", viviendas: fViviendas?.value.trim() ?? "",
        pagina: "inicio", consentimiento: true, web: fWeb?.value ?? "",
        utm_source: utm("utm_source"), utm_medium: utm("utm_medium"), utm_campaign: utm("utm_campaign"),
      };
      fetch(LEADS_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos), signal: señal })
        .then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) as { error?: string } }))
        .then((res) => {
          if (res.ok) {
            (form as HTMLFormElement).reset();
            aviso.className = "aviso ok";
            aviso.textContent = `¡Gracias, ${nombre.split(" ")[0]}! Raquel te llamará muy pronto.`;
            if (boton) boton.textContent = "Enviado";
            return;
          }
          if (boton) { boton.disabled = false; boton.textContent = "Hablar con Raquel"; }
          aviso.textContent = res.j.error || "No se ha podido enviar. Inténtalo otra vez.";
        })
        .catch((err: unknown) => {
          if ((err as Error)?.name === "AbortError") return;
          if (boton) { boton.disabled = false; boton.textContent = "Hablar con Raquel"; }
          aviso.replaceChildren("No se ha podido enviar ahora mismo. Escríbeme por ", linkedin(), " y te respondo.");
        });
    }, { signal: señal });

    /* ---------- Limpieza: el DOM vuelve a como llegó del servidor ---------- */
    return () => {
      vivo = false;
      escucha.abort();
      observadores.forEach((o) => o.disconnect());
      esperas.forEach((t) => window.clearTimeout(t));
      window.clearTimeout(cierre);
      cuadros.forEach((c) => cancelAnimationFrame(c));

      raiz.classList.remove("js");
      revelables.forEach((el) => el.classList.remove("visto"));
      ganaVideo?.pause();

      fila.style.removeProperty("--hueco");
      nav.classList.remove("junta");

      panel.classList.remove("abierto"); velo.classList.remove("abierto");
      panel.hidden = true; velo.hidden = true;
      document.body.style.overflow = "";
      fondo.forEach((n) => { n.inert = false; });
      ham.classList.remove("abierto");
      ham.setAttribute("aria-expanded", "false");
      ham.setAttribute("aria-label", "Abrir menú");

      conTabindex.forEach((el) => el.removeAttribute("tabindex"));
      copias.forEach((c) => c.remove());
      cifras.forEach((c, i) => { c.textContent = textoCifras[i]; });
      aviso.replaceChildren();
      fNombre.removeAttribute("aria-invalid");
      fTelefono.removeAttribute("aria-invalid");
    };
  }, []);

  return null;
}
