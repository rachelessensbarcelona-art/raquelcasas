import { espera } from "./espera";

export default function Contacto() {
  return (
    <section className="bloque contacto" id="contacto">
      <div className="ancho">
        <div className="contacto-texto">
          <span className="etiqueta revela">Tu próxima obra</span>
          <h2 className="titular h2 revela" style={espera(".1s")}>Hablemos de tu próxima obra.</h2>
          <p className="revela" style={espera(".2s")}>Cuéntame qué estás construyendo o reformando y te explico cómo te puedo ayudar.</p>
        </div>
        <form id="formContacto" className="revela" style={espera(".2s")} noValidate>
          <div className="campo"><label htmlFor="fNombre">Nombre</label><input id="fNombre" name="nombre" autoComplete="name" required /></div>
          <div className="campo"><label htmlFor="fTelefono">Teléfono</label><input id="fTelefono" name="telefono" type="tel" autoComplete="tel" required /></div>
          <div className="campo"><label htmlFor="fPerfil">Eres</label>
            <select id="fPerfil" name="perfil"><option value="">Elige una opción</option><option>Constructor</option><option>Promotor</option><option>Reformista</option><option>Otro</option></select>
          </div>
          <div className="campo"><label htmlFor="fViviendas">Viviendas o proyecto</label><input id="fViviendas" name="viviendas" placeholder="Por ejemplo, 24 viviendas en Málaga" /></div>
          <label className="consiente"><input type="checkbox" id="fConsiente" name="consentimiento" required /> <span>Acepto que Raquel Rodríguez use estos datos solo para contactarme sobre mi proyecto. Puedo pedir que los borre cuando quiera.</span></label>
          <div className="trampa" aria-hidden="true"><label htmlFor="fWeb">No rellenes este campo</label><input id="fWeb" name="web" tabIndex={-1} autoComplete="off" /></div>
          <button className="enviar" type="submit">Hablar con Raquel</button>
          <p className="aviso" id="aviso" role="status"></p>
        </form>
      </div>
    </section>
  );
}
