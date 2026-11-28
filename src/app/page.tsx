import { CollectionSection } from "@/components/catalog/CollectionSection";
import { Contact } from "@/components/community/Contact";
import { Newsletter } from "@/components/community/Newsletter";
import { Marquee } from "@/components/editorial/Marquee";
import { Hero } from "@/components/hero/Hero";
import { Intro } from "@/components/intro/Intro";
import { Construction } from "@/components/story/Construction";
import { DetailBand } from "@/components/story/DetailBand";
import { DropStory } from "@/components/story/DropStory";
import { Manifesto } from "@/components/story/Manifesto";
import { ShopTheLook } from "@/components/story/ShopTheLook";
import { homeConfig } from "@/config/home.config";
import { marqueeItems } from "@/data/story";
import { getCatalog } from "@/lib/catalog";
import { pickDrops } from "@/lib/drops/pick";

/**
 * Portada: apertura → campaña → cinta → prendas → manifiesto → construcción 80/20 →
 * historia del drop → shop the look → detalle → registro (15 %) → contacto.
 * El carrito y el pie viven en el layout.
 */
export default async function HomePage() {
  const catalog = await getCatalog();
  const { current, next } = pickDrops(catalog);
  const featured = current ?? next;

  return (
    <>
      <Intro />
      <Hero variant={homeConfig.heroVariant} drop={featured} />
      <Marquee items={marqueeItems} />
      <CollectionSection featured={featured} />
      <Manifesto />
      <Construction />
      <DropStory catalog={catalog} />
      <ShopTheLook catalog={catalog} />
      <DetailBand />
      <Newsletter settings={catalog.settings} />
      <Contact settings={catalog.settings} />
    </>
  );
}
