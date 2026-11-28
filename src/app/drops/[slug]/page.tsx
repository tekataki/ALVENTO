import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Photo } from "@/components/Photo";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Countdown } from "@/components/drops/Countdown";
import { getCatalog } from "@/lib/catalog";
import { productById, visibleDrops } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { dropHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import gridStyles from "@/components/catalog/CatalogGrid.module.css";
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

  return (
    <div className="container">
      <header className={styles.hero}>
        {drop.heroImage ? (
          <div className={styles.heroMedia}>
            <Photo id={drop.heroImage} sizes="(max-width: 899px) 100vw, 55vw" priority />
          </div>
        ) : null}
        <div className={styles.heroText}>
          <p className="label muted">Drop</p>
          <h1 className="section-title" style={{ fontSize: "var(--text-2xl)" }}>
            {drop.code}
            {drop.name ? ` · ${drop.name}` : ""}
          </h1>
          <p className="muted">{drop.summary}</p>
          <Countdown drop={drop} />
        </div>
      </header>

      {products.length ? (
        <section aria-labelledby="drop-products" style={{ paddingBottom: "var(--section)" }}>
          <div className="section-head">
            <h2 id="drop-products" className="section-title">
              Prendas del drop
            </h2>
          </div>
          <ul className={gridStyles.grid}>
            {products.flatMap((p) =>
              p.colors.map((c) => (
                <li key={`${p.id}-${c.id}`}>
                  <ProductCard product={p} color={c} />
                </li>
              )),
            )}
          </ul>
        </section>
      ) : (
        <p className="muted" style={{ paddingBottom: "var(--section)" }}>
          Las prendas de este drop se publican cuando estén confirmadas.
        </p>
      )}
    </div>
  );
}
