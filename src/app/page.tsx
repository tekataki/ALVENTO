import Link from "next/link";
import { CatalogGrid } from "@/components/catalog/CatalogGrid";
import { DropsSection, pickDrops } from "@/components/drops/DropsSection";
import { Lookbook } from "@/components/editorial/Lookbook";
import { Pause } from "@/components/editorial/Pause";
import { Hero } from "@/components/hero/Hero";
import { Intro } from "@/components/intro/Intro";
import { homeConfig } from "@/config/home.config";
import { getCatalog } from "@/lib/catalog";
import styles from "./page.module.css";

export default async function HomePage() {
  const catalog = await getCatalog();
  const { current, next } = pickDrops(catalog);
  const featured = current ?? next;

  return (
    <>
      <Intro />
      <Hero variant={homeConfig.heroVariant} drop={featured} />

      <section id="coleccion" className={styles.collection} aria-labelledby="coleccion-title">
        <div className="container">
          <div className="section-head">
            <h2 id="coleccion-title" className="section-title">
              Colección{featured ? <span className={styles.drop}> {featured.code}</span> : null}
            </h2>
            <Link href="/tienda/" className="link">
              Ver tienda
            </Link>
          </div>
          <CatalogGrid headingId="coleccion-title" />
        </div>
      </section>

      <Pause image={homeConfig.pause.image} label={homeConfig.pause.label} />
      <DropsSection catalog={catalog} />
      <Lookbook catalog={catalog} />
    </>
  );
}
