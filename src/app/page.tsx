import { Newsletter } from "@/components/community/Newsletter";
import { PiezasNuevas } from "@/components/drops/PiezasNuevas";
import { Vuelta } from "@/components/drops/Vuelta";
import { Hero } from "@/components/hero/Hero";
import { ComoSePide } from "@/components/home/ComoSePide";
import { Dudas } from "@/components/home/Dudas";
import { Equipo } from "@/components/home/Equipo";
import { Fit } from "@/components/home/Fit";
import { Prendas } from "@/components/home/Prendas";
import { Intro } from "@/components/intro/Intro";
import { getCatalog } from "@/lib/catalog";
import { publishedProducts } from "@/lib/catalog/queries";
import { pickDrops } from "@/lib/drops/pick";

/**
 * Portada. El orden es el de quien compra: qué es → qué hay y cuánto cuesta → cómo se pide →
 * el conjunto completo → lo que viene → tu código → dudas → registro.
 */
export default async function HomePage() {
  const catalog = await getCatalog();
  const { current, next } = pickDrops(catalog);
  const upcoming = next && publishedProducts(catalog).some((p) => p.dropId === next.id) ? next : null;

  return (
    <>
      <Intro />
      <Hero />
      <Prendas drop={current} />
      <ComoSePide />
      <Fit />
      {upcoming ? (
        <div id="drop-002">
          <Vuelta />
          <PiezasNuevas drop={upcoming} />
        </div>
      ) : null}
      <Equipo />
      <Dudas />
      <Newsletter settings={catalog.settings} />
    </>
  );
}
