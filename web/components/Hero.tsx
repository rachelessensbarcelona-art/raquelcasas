export default function Hero() {
  return (
    <section className="recorrido" id="inicio" aria-label="Recorrido por una casa equipada por Raquel">
      <a className="saltar" href="#soluciones">Saltar el recorrido</a>
      <div className="pegado">
        <video className="lienzo" id="lienzo" muted playsInline preload="none" poster="/assets/casa/promocion.jpg" aria-hidden="true"></video>
        <div className="nitidas" role="img" aria-label="Recorrido por una casa sostenible: llegada desde el estanque, cocina, baño y dormitorio">
          <img src="/assets/casa/promocion.jpg" alt="" style={{ opacity: 1 }} fetchPriority="high" decoding="async" />
          <img src="/assets/casa/salon.jpg" alt="" decoding="async" />
          <img src="/assets/casa/bano.jpg" alt="" decoding="async" />
          <img src="/assets/casa/dormitorio.jpg" alt="" decoding="async" />
        </div>
        <video className="bucle-portada" id="buclePortada" muted loop playsInline preload="auto" src="/assets/video/escena-1080.mp4" aria-hidden="true"></video>
        <div className="velo"></div>
        <div className="carga" id="carga" aria-hidden="true"></div>

        <header className="cabeza">
          <a className="firma" href="#inicio">Raquel Rodríguez<small>Construir, equipar y vender viviendas sostenibles</small></a>
          <a className="hablar" href="#contacto">Hablar con Raquel</a>
        </header>

        <ol className="paradas" id="paradas" aria-label="Paradas del recorrido">
          <li data-parada="0">Llegada</li>
          <li data-parada="1">Cocina</li>
          <li data-parada="2">Baño</li>
          <li data-parada="3">Dormitorio</li>
        </ol>

        <div className="capitulo portada" data-desde="0" data-hasta=".09">
          <span className="num">Muy exclusivo · Para constructores, promotores y reformistas</span>
          <h1>Una nueva forma de<br />vender casas sostenibles.</h1>
          <p>Creamos una experiencia exclusiva para tu comprador. No es para todo el mundo. Baja y descúbrela.</p>
          <span className="baja"><i aria-hidden="true"></i>Baja para entrar</span>
        </div>
        <div className="capitulo" data-desde=".16" data-hasta=".32">
          <span className="num">Llegada</span>
          <h2>Así ve tu comprador una casa equipada.</h2>
        </div>
        <div className="capitulo" data-desde=".4" data-hasta=".5">
          <span className="num">01 · Cocina</span>
          <h2>Agua saludable para beber.</h2>
          <p>Instalo un equipo japonés en la cocina. Agua saludable de máxima calidad para beber y cocinar, sin comprar garrafas.</p>
        </div>
        <div className="capitulo" data-desde=".62" data-hasta=".7">
          <span className="num">02 · Baño</span>
          <h2>Ducha sin cloro.</h2>
          <p>El agua de la ducha también llega sin cloro. Es algo que casi ninguna otra promoción ofrece.</p>
        </div>
        <div className="capitulo" data-desde=".87" data-hasta="1.2">
          <span className="num">03 · Dormitorio</span>
          <h2>Textiles sostenibles.</h2>
          <p>Textiles hechos con materiales sostenibles. Así la casa es sostenible también por dentro. Y del comprador me encargo yo.</p>
          <a className="boton-blanco" href="#contacto">Quiero esto en mis viviendas</a>
        </div>
      </div>
    </section>
  );
}
