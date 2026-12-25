import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/catalog/ProductCard";
import { DropPanel } from "@/components/drops/DropPanel";
import { ArrowIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/catalog";
import { productById, visibleDrops } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { CATALOG_HREF, dropHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "../drops.module.css";

export const dynamicParams = false;

export async function generateStaticParams() {
  const drops = visibleDrops(await getCatalog());
  // Hosting estático: al menos una página; sin drops visibles, la ruta responde 404.
  return drops.length ? drops.map((d) => ({ slug: d.slug })) : [{ slug: "proximamente" }];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const drop = visibleDrops(await getCatalog()).find((d) => d.slug === slug);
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

/** Un drop y sus prendas, listas para pedirse (o para decir "La quiero" si no ha abierto). */
export default async function DropPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catalog = await getCatalog();
  const drop = visibleDrops(catalog).find((d) => d.slug === slug);
  if (!drop) notFound();
  const items = drop.productIds
    .map((id) => productById(catalog, id))
    .filter((p): p is NonNullable<typeof p> => p !== null && p.status === "published")
    .flatMap((product) => product.colors.map((color) => ({ product, color })));

  return (
    <>
      <DropPanel drop={drop} page />
      <section id="prendas-del-drop" className={`container ${styles.items}`} aria-label={`Prendas del ${drop.code}`}>
        {items.length ? (
          <ul className={styles.grid}>
            {items.map(({ product, color }, i) => (
              <li key={`${product.id}-${color.id}`}>
                <ProductCard product={product} color={color} index={i} titleAs="h2" entrance />
              </li>
            ))}
          </ul>
        ) : (
          <div className={styles.empty}>
            <p>Las prendas de este drop se publican cuando estén confirmadas.</p>
            <Link href={CATALOG_HREF} className="btn">
              Ver la tienda <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        )}
      </section>
    </>
  );
}
