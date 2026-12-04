export default function Nav() {
  return (
    <>
      <header className="nav oculta" id="nav">
        <div className="nav-fila" id="navFila">
          <a className="pastilla p-marca" href="#inicio">Raquel Rodríguez</a>
          <nav className="pastilla p-menu" aria-label="Secciones">
            <a href="#inicio">La casa</a>
            <a href="#soluciones">Soluciones</a>
            <a href="#raquel">Quién soy</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <div className="pastilla p-accion"><a className="boton-oscuro" href="#contacto">Hablar con Raquel</a></div>
        </div>
        <div className="nav-movil">
          <a className="marca" href="#inicio">Raquel Rodríguez</a>
          <div className="lado">
            <a className="boton-oscuro" href="#contacto">Hablar</a>
            <button className="ham" id="ham" aria-label="Abrir menú" aria-expanded="false" aria-controls="panelMenu"><span></span><span></span></button>
          </div>
        </div>
      </header>
      <div className="velo-menu" id="veloMenu" hidden></div>
      <nav className="panel-menu" id="panelMenu" hidden aria-label="Menú">
        <a href="#inicio">La casa</a>
        <a href="#soluciones">Soluciones</a>
        <a href="#raquel">Quién soy</a>
        <a href="#contacto">Contacto</a>
      </nav>
    </>
  );
}
