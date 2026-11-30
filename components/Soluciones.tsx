import { espera } from "./espera";
import Armonizacion from "./Armonizacion";

export default function Soluciones() {
  return (
    <section className="bloque soluciones" id="soluciones">
      <div className="ancho">
        <div className="sol-cab">
          <span className="etiqueta revela">Lo que hago</span>
          <h2 className="titular h2 revela" style={espera(".1s")}>Te ayudo con cuatro cosas.</h2>
          <p className="revela" style={espera(".2s")}>Organizar la obra, equipar la vivienda, protegerla y venderla mejor.</p>
        </div>
        <ul className="rasgos revela" aria-label="Lo sostenible que se ve en la casa">
          <li><b>Agua saludable</b><span>Para beber y cocinar, y ducha sin cloro.</span></li>
          <li><b>Casa protegida</b><span>Del wifi y de las antenas.</span></li>
          <li><b>Textiles sostenibles</b><span>Hechos con materiales sostenibles.</span></li>
          <li><b>Menos papeleo</b><span>La obra, organizada desde el móvil.</span></li>
        </ul>

        <article className="sol revela">
          <div className="sol-foto"><img src="/assets/casa/obra.jpg" alt="Casa sostenible de piedra y madera en obra, con una tableta y planos sobre la mesa" loading="lazy" width={2560} height={1440} /></div>
          <div className="sol-texto">
            <span className="sol-num">01</span>
            <h3>Gestión de obra</h3>
            <p className="sol-frase">Un programa para llevar tu obra desde el móvil.</p>
            <p>Una herramienta para hacer presupuestos, seguir la obra y atender a tus clientes desde el móvil. Menos papel, menos viajes y menos errores.</p>
          </div>
        </article>

        <article className="sol sol-inversa revela">
          <div className="sol-foto"><img src="/assets/casa/bano.jpg" alt="Baño de piedra con ducha de lluvia y ventanal al jardín" loading="lazy" width={2560} height={1440} /></div>
          <div className="sol-texto">
            <span className="sol-num">02</span>
            <h3>Equipamiento sostenible japonés</h3>
            <p className="sol-frase">Cada casa se entrega con agua saludable para beber y ducha sin cloro.</p>
            <p>Tu promoción se diferencia de las demás y, por cada vivienda vendida, ganas un dinero extra. Yo me encargo de todo con el comprador.</p>
            <span className="sol-sello">Muy exclusivo</span>
          </div>
        </article>

        <article className="sol revela">
          <div className="sol-foto"><img src="/assets/casa/dormitorio.jpg" alt="Dormitorio con ropa de cama de lino y ventanal al estanque" loading="lazy" width={2560} height={1440} /></div>
          <div className="sol-texto">
            <span className="sol-num">03</span>
            <h3>Textiles sostenibles</h3>
            <p className="sol-frase">Textiles hechos con materiales sostenibles.</p>
            <p>Para el piso piloto y para la entrega de llaves. Así toda la casa es sostenible, también por dentro.</p>
          </div>
        </article>

        <Armonizacion />
      </div>
    </section>
  );
}
