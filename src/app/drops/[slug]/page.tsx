import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Countdown } from "@/components/drops/Countdown";
import { DropChapter } from "@/components/story/DropStory";
import { ScrollScene } from "@/components/story/ScrollScene";
import { WindLines } from "@/components/story/WindLines";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, MailIcon } from "@/components/ui/icons";
import { dropChapters } from "@/data/drops";
import { getCatalog } from "@/lib/catalog";
import { productById, visibleDrops } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { CATALOG_HREF, dropHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "../drops.module.css";

export const dynamicParams = false;

export async function generateStaticParams() {
  const catalog = await getCatalog();
  const drops = visibleDrops(catalog);
  // Hosting estático: al menos una página; sin drops visibles, la ruta responde 404.
  return drops.length ? drops.map((d) => ({ slug: d.slug })) : [{ slug: "proximamente" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const catalog = await getCatalog();
  const drop = visibleDrops(catalog).find((d) => d.slug === slug);
  if (!drop) return { title: "Drop no encontrado", robots: { index: false } };
  const image = getMedia(drop.heroImage);
  return {
    title: drop.name ? `${drop.code} · ${drop.name}` : drop.code,
    description: drop.summary,
    alternates: { canonical: absoluteUrl(dropHref(drop.slug)) },
    openGraph: {
      url: absoluteUrl(dropHref(drop.slug)),
      images: image ? [{ url: absoluteUrl(image.og ?? image.jpg), alt: image.alt }] : undefined,
    },
  };
}

export default async function DropPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const drop = visibleDrops(catalog).find((d) => d.slug === slug);
  if (!drop) notFound();
  const products = drop.productIds
    .map((id) => productById(catalog, id))
    .filter((p): p is NonNullable<typeof p> => p !== null && p.status === "published");
  const live = drop.status === "live";

  return (
    <>
      <section className={`section--dark ${styles.detailHero}`} data-header-overlay="" data-tone="dark" aria-labelledby="drop-title">
        <div className={`container ${styles.detailGrid}`}>
          <div className={styles.detailText}>
            <Link href="/drops/" className={`arrow-link ${styles.back} ${styles.rise}`}>
              <ArrowIcon size={16} />
              <span className="link-wind">Todos los drops</span>
            </Link>
            <h1 id="drop-title" className={`${styles.detailTitle} ${styles.rise}`} data-delay="1">
              <span className="mono">{drop.code}</span>
              {drop.name ? (
                <>
                  {" "}
                  <span className={styles.detailName}>{drop.name}</span>
                </>
              ) : null}
            </h1>
            <p className={`${styles.detailSummary} ${styles.rise}`} data-delay="2">
              {drop.summary}
            </p>
            {live ? (
              <>
                <p className={`status ${styles.rise}`} data-state="available" data-delay="2">
                  Disponible ahora
                </p>
                <a href="#prendas-del-drop" className={`btn btn--light btn--lg ${styles.rise}`} data-delay="3" data-magnetic>
                  <RollLabel>Ver las piezas</RollLabel>
                  <ArrowIcon className="btn__arrow" />
                </a>
              </>
            ) : (
              <>
                <div className={`${styles.detailCountdown} ${styles.rise}`} data-delay="2">
                  <Countdown drop={drop} tone="dark" />
                </div>
                <Link href="/#registro" className={`btn btn--outline-light btn--lg ${styles.rise}`} data-delay="3" data-testid="drop-notify">
                  <MailIcon size={18} />
                  <RollLabel>Avísame</RollLabel>
                  <ArrowIcon className="btn__arrow" />
                </Link>
              </>
            )}
          </div>

          {drop.heroImage ? (
            <div className={`${styles.detailMedia} ${styles.rise}`} data-delay="1">
              <Photo id={drop.heroImage} sizes="(max-width: 899px) 100vw, 55vw" priority imgClassName={styles.detailImg} />
            </div>
          ) : (
            <WindLines className={styles.detailWind} />
          )}
        </div>
      </section>

      <section id="prendas-del-drop" className={styles.products} aria-labelledby="drop-products">
        <div className="container">
          <header className={styles.productsHead}>
            <p className={`eyebrow ${styles.productsKicker}`}>{drop.code}</p>
            <h2 id="drop-products" className={styles.productsTitle}>
              Prendas del drop
            </h2>
          </header>
          {products.length ? (
            <ul className={styles.productGrid}>
              {products.flatMap((p) =>
                p.colors.map((c) => (
                  <li key={`${p.id}-${c.id}`}>
                    <ProductCard product={p} color={c} />
                  </li>
                )),
              )}
            </ul>
          ) : (
            <div className={styles.empty}>
              <p>Las prendas de este drop se publican cuando estén confirmadas.</p>
              <Link href={CATALOG_HREF} className="arrow-link">
                <span className="link-wind">Ver la tienda</span>
                <ArrowIcon className="btn__arrow" size={16} />
              </Link>
            </div>
          )}
        </div>
      </section>

      {dropChapters[drop.id] ? (
        <ScrollScene className={`section section--sand ${styles.chapter}`} aria-labelledby={`capitulo-${drop.slug}`}>
          <div className="container">
            <DropChapter catalog={catalog} drop={drop} headingLevel="h2" showDetailsLink={false} />
          </div>
        </ScrollScene>
      ) : null}
    </>
  );
}
