"use client";

import { useEffect } from "react";

/* 04 · Armonización: las ondas del wifi y de las antenas se paran en la cúpula que protege la casa. */
type Fuente = { x: number; y: number; nombre: string; tipo: "antena" | "wifi"; fase: number };

export default function Armonizacion() {
  useEffect(() => {
  var art = document.querySelector('.sol-escudo') as HTMLElement | null; if (!art) return;
  var caja = art.querySelector('.escudo-foto') as HTMLElement, cv = caja.querySelector('canvas') as HTMLCanvasElement, cx = cv.getContext('2d')!;
  var boton = art.querySelector('.escudo-boton') as HTMLButtonElement, txtBoton = art.querySelector('.escudo-estado') as HTMLElement, txtChip = art.querySelector('.escudo-chip-texto') as HTMLElement;
  var IW = 2560, IH = 1440;
  var CUP = { x: 1590, y: 960, rx: 780, ry: 640 };
  var FUENTES: Fuente[] = [
    { x: 360, y: 300, nombre: 'Antenas móviles', tipo: 'antena', fase: 0 },
    { x: 560, y: 880, nombre: 'Wifi', tipo: 'wifi', fase: .5 }
  ];
  var reducir = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var activo = true, mezcla = 1, W = 0, H = 0, s = 1, ox = 0, oy = 0, dpr = 1, visible = false, raf = 0, t0 = 0;
  var fuente = getComputedStyle(document.body).fontFamily;

  function medir(){
    var r = caja.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    s = Math.max(W / IW, H / IH); ox = (W - IW * s) / 2; oy = (H - IH * s) / 2;
  }
  function px(x: number){ return ox + x * s; } function py(y: number){ return oy + y * s; }
  function cupula(esc?: number, seguir?: boolean){
    esc = esc || 1; var x = px(CUP.x), y = py(CUP.y), rx = CUP.rx * s * esc, ry = CUP.ry * s * esc;
    if (!seguir) cx.beginPath(); cx.moveTo(x - rx, y); cx.ellipse(x, y, rx, ry, 0, Math.PI, 2 * Math.PI); cx.closePath();
  }
  function ondas(t: number, color: string, alfaMax: number){
    var maxR = 2300 * s, paso = 300 * s, vel = 260 * s;
    FUENTES.forEach(function(f: Fuente){
      var x = px(f.x), y = py(f.y);
      for (var r = (t * vel + f.fase * paso) % paso; r < maxR; r += paso){
        if (r < 8) continue;
        var a = alfaMax * Math.pow(1 - r / maxR, 1.4);
        cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2);
        cx.strokeStyle = color.replace('A', a.toFixed(3)); cx.lineWidth = Math.max(1.6, 6 * s); cx.stroke();
      }
    });
  }
  function icono(f: Fuente){
    var x = px(f.x), y = py(f.y), k = Math.max(.55, s * 2.2);
    cx.save(); cx.strokeStyle = 'rgba(255,255,255,.95)'; cx.fillStyle = '#fff'; cx.lineWidth = 2 * k; cx.lineCap = 'round';
    if (f.tipo === 'antena'){
      cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 16 * k, y + 70 * k); cx.moveTo(x, y); cx.lineTo(x + 16 * k, y + 70 * k);
      cx.moveTo(x - 6 * k, y + 26 * k); cx.lineTo(x + 6 * k, y + 26 * k); cx.moveTo(x - 11 * k, y + 48 * k); cx.lineTo(x + 11 * k, y + 48 * k); cx.stroke();
    } else {
      for (var i = 1; i <= 3; i++){ cx.beginPath(); cx.arc(x, y + 4 * k, i * 7 * k, -Math.PI * .78, -Math.PI * .22); cx.stroke(); }
    }
    cx.shadowColor = 'rgba(255,200,150,.9)'; cx.shadowBlur = 12; cx.beginPath(); cx.arc(x, y + (f.tipo === 'wifi' ? 4 * k : 0), 3.4 * k, 0, Math.PI * 2); cx.fill();
    cx.restore();
    // etiqueta
    var tam = W < 560 ? 11 : 13; cx.font = '600 ' + tam + 'px ' + fuente;
    var tw = cx.measureText(f.nombre).width, ph = tam + 12, pw = tw + 22, lx = x - pw / 2, ly = f.tipo === 'antena' ? y - ph - 12 * k : y + 26 * k;
    lx = Math.max(8, lx);
    cx.fillStyle = 'rgba(20,18,15,.55)'; cx.beginPath(); if (cx.roundRect) cx.roundRect(lx, ly, pw, ph, ph / 2); else cx.rect(lx, ly, pw, ph); cx.fill();
    cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.fillText(f.nombre, lx + 11, ly + ph / 2 + .5);
  }
  function dibujar(t: number){
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
    var m = mezcla;
    var calido = 'rgba(255,' + Math.round(150 + 70 * m) + ',' + Math.round(110 + 80 * m) + ',A)';
    // 1. ondas fuera de la cúpula
    cx.save(); cx.beginPath(); cx.rect(0, 0, W, H); cupula(1, true); cx.clip('evenodd'); ondas(t, calido, .95); cx.restore();
    // 2. ondas dentro de la casa (solo sin armonizador)
    if (m < .99){ cx.save(); cupula(); cx.clip(); cx.fillStyle = 'rgba(255,90,60,' + (.10 * (1 - m)).toFixed(3) + ')'; cx.fillRect(0, 0, W, H); ondas(t, 'rgba(255,120,90,A)', .85 * (1 - m)); cx.restore(); }
    // 3. destello donde las ondas chocan con la cúpula
    if (m > .01){ cx.save(); cupula(1.035); cupula(.995, true); cx.clip('evenodd'); ondas(t, 'rgba(255,255,255,A)', 1.6 * m); cx.restore(); }
    // 4. la cúpula de cristal
    if (m > .01){
      var x = px(CUP.x), y = py(CUP.y), rx = CUP.rx * s, ry = CUP.ry * s, pulso = .5 + .5 * Math.sin(t * 1.6);
      cx.save(); cx.globalAlpha = m;
      var g = cx.createLinearGradient(0, y - ry, 0, y);
      g.addColorStop(0, 'rgba(255,255,255,.16)'); g.addColorStop(.6, 'rgba(200,230,255,.06)'); g.addColorStop(1, 'rgba(160,230,200,.12)');
      cupula(); cx.fillStyle = g; cx.fill();
      var rg = cx.createRadialGradient(x, y - ry * .35, 0, x, y - ry * .35, rx);
      rg.addColorStop(0, 'rgba(255,240,220,' + (.10 + .05 * pulso).toFixed(3) + ')'); rg.addColorStop(1, 'rgba(255,240,220,0)');
      cupula(); cx.fillStyle = rg; cx.fill();
      cx.lineWidth = 1; cx.strokeStyle = 'rgba(255,255,255,.14)';
      [.62, .25].forEach(function(f: number){ cx.beginPath(); cx.ellipse(x, y, rx * f, ry, 0, Math.PI, 2 * Math.PI); cx.stroke(); });
      cx.beginPath(); cx.ellipse(x, y - ry * .5, rx * .87, ry * .1, 0, 0, Math.PI * 2); cx.stroke();
      cx.shadowColor = 'rgba(255,236,210,.95)'; cx.shadowBlur = 16 + 10 * pulso; cx.lineWidth = 2.2; cx.strokeStyle = 'rgba(255,255,255,.9)';
      cx.beginPath(); cx.ellipse(x, y, rx, ry, 0, Math.PI, 2 * Math.PI); cx.stroke();
      cx.shadowBlur = 0; cx.lineWidth = 1.6; cx.strokeStyle = 'rgba(255,255,255,.55)';
      cx.beginPath(); cx.ellipse(x, y, rx, ry * .1, 0, 0, Math.PI * 2); cx.stroke();
      cx.lineWidth = 4; cx.lineCap = 'round'; cx.strokeStyle = 'rgba(255,255,255,.5)';
      cx.beginPath(); cx.ellipse(x, y, rx * .93, ry * .93, 0, Math.PI * 1.13, Math.PI * 1.36); cx.stroke();
      cx.restore();
    }
    FUENTES.forEach(icono);
  }
  function bucle(ts: number){
    raf = 0; if (!t0) t0 = ts; var t = (ts - t0) / 1000;
    var meta = activo ? 1 : 0; mezcla += (meta - mezcla) * .08; if (Math.abs(meta - mezcla) < .002) mezcla = meta;
    dibujar(t);
    if (visible && !reducir) raf = requestAnimationFrame(bucle);
    else if (mezcla !== meta) raf = requestAnimationFrame(bucle);
  }
  function arrancar(){ if (!raf) raf = requestAnimationFrame(bucle); }
  function alPulsar(){
    activo = !activo; 
    txtBoton.textContent = activo ? 'Armonizador activado' : 'Armonizador desactivado'; boton.setAttribute('aria-pressed', String(activo));
    txtChip.textContent = activo ? 'Casa protegida' : 'Sin proteger';
    caja.classList.toggle('escudo-apagado', !activo);
    if (reducir) mezcla = activo ? 1 : 0;
    arrancar();
  }
  boton.addEventListener('click', alPulsar);
  var obs = new IntersectionObserver(function(e){ visible = e[0].isIntersecting; if (visible) arrancar(); }, { rootMargin: '100px' });
  obs.observe(caja);
  var tr: number | undefined;
  function alCambiar(){ clearTimeout(tr); tr = window.setTimeout(function(){ medir(); arrancar(); }, 120); }
  window.addEventListener('resize', alCambiar);
  medir(); arrancar();
  return function(){ cancelAnimationFrame(raf); clearTimeout(tr); obs.disconnect(); window.removeEventListener('resize', alCambiar); boton.removeEventListener('click', alPulsar); };
}, []);

  return (
    <article className="sol sol-inversa sol-escudo revela" id="armonizacion">
      <div className="sol-foto escudo-foto">
        <img src="/assets/hero-sostenible.jpg" alt="Casa sostenible de piedra y madera protegida por una cúpula de luz frente a las ondas del wifi y de las antenas" loading="lazy" width={2560} height={1440} />
        <canvas aria-hidden="true" />
        <span className="escudo-chip" aria-live="polite"><i /><span className="escudo-chip-texto">Casa protegida</span></span>
      </div>
      <div className="sol-texto">
        <span className="sol-num">04</span>
        <h3>Armonización electromagnética</h3>
        <p className="sol-frase">Tu casa, protegida del wifi y de las antenas.</p>
        <p>Instalo un armonizador que equilibra la contaminación electromagnética del wifi, de los móviles y de las antenas cercanas. Una casa más tranquila por dentro.</p>
        <button type="button" className="escudo-boton" aria-pressed="true"><span className="interruptor" aria-hidden="true" /><span className="escudo-estado">Armonizador activado</span></button>
        <p className="escudo-pista">Pulsa el botón y mira la diferencia.</p>
      </div>
    </article>
  );
}
