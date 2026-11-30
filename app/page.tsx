import Nav from "@/components/Nav";
import Hero from "@/components/Hero";
import Soluciones from "@/components/Soluciones";
import Ventajas from "@/components/Ventajas";
import Sobre from "@/components/Sobre";
import Contacto from "@/components/Contacto";
import Pie from "@/components/Pie";
import Interacciones from "@/components/Interacciones";
import Promocion from "@/components/Promocion";

export default function Page() {
  return (
    <>
      <Nav />
      <Hero />
      <main>
        <Soluciones />
        <Ventajas />
        <Sobre />
        <Contacto />
      </main>
      <Pie />
      <Interacciones />
      <Promocion />
    </>
  );
}
