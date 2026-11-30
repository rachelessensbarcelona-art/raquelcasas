import { espera } from "./espera";

export default function Sobre() {
  return (
    <section className="bloque sobre" id="raquel">
      <div className="ancho">
        <div className="raquel revela">
          <img src="/assets/casa/raquel-foto.jpg" alt="Raquel Rodríguez" width={1199} height={1312} loading="lazy" />
          <div className="raquel-nombre"><i aria-hidden="true"></i><b>Raquel Rodríguez</b><span>Construir, equipar y vender viviendas sostenibles</span></div>
        </div>
        <div className="sobre-texto">
          <span className="etiqueta revela">Quién soy</span>
          <h2 className="titular h2 revela" style={espera(".1s")}>Soy Raquel Rodríguez.</h2>
          <p className="revela" style={espera(".2s")}>Llevo más de 20 años vendiendo y dirigiendo equipos comerciales en varios países. Trabajo contigo en persona y uso herramientas digitales e inteligencia artificial para que todo sea más fácil.</p>
          <a className="enlace-linkedin revela" style={espera(".3s")} href="https://www.linkedin.com/in/raquel-rodr%C3%ADguez-gil-b43346195" target="_blank" rel="noopener noreferrer">Ver mi perfil en LinkedIn</a>
        </div>
      </div>
    </section>
  );
}
