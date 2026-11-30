import { espera } from "./espera";

export default function Ventajas() {
  return (
    <section className="bloque gana" id="ventajas">
      <div className="ancho">
        <div className="gana-cab">
          <span className="etiqueta revela">Qué ganas tú</span>
          <h2 className="titular h2 revela" style={espera(".1s")}>Tus casas tienen algo que las demás no tienen.</h2>
        </div>
        <div className="gana-foto gana-video revela"><video src="/assets/video/corporativo-16x9.mp4" poster="/assets/video/corporativo-16x9.jpg" controls playsInline preload="metadata" aria-label="Vídeo: qué ofrece Raquel a constructores, promotores y reformistas" /></div>
        <ol className="gana-lista">
          <li className="revela"><b>Exclusividad</b><p>Tu promoción ofrece algo que las demás de la zona no tienen.</p></li>
          <li className="revela" style={espera(".1s")}><b>Ganas más</b><p>Te llevas un dinero extra por cada vivienda vendida.</p></li>
          <li className="revela" style={espera(".2s")}><b>Sin complicaciones</b><p>Yo hablo con cada comprador y lo gestiono todo.</p></li>
        </ol>
      </div>
    </section>
  );
}
