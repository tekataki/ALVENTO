import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductView } from "@/components/product/ProductView";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/catalog";
import { availabilityOf, colorOf, dropOf, isUpcoming, priceOf, productBySlug, publishedProducts } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { productHref } from "@/lib/routes";
import { absoluteUrl, isPreview, SITE } from "@/lib/site";
import styles from "../tienda.module.css";

/** Sin prendas publicadas: una sola página de espera (sin indexar). */
function ComingSoon() {
  return (
    <div className={`container ${styles.soon}`}>
      <h1 className={styles.soonTitle}>Las prendas se publican pronto.</h1>
      <p className={styles.lead}>Estamos confirmando precios, tallas y existencias. Mientras, mira lo que viene.</p>
      <div className={styles.soonActions}>
        <Link href="/drops/" className="btn btn--lg">
          <RollLabel>Ver drops</RollLabel>
          <ArrowIcon className="btn__arrow" />
        </Link>
        <Link href="/lookbook/" className="btn btn--lg btn--ghost">
          <RollLabel>Ver lookbook</RollLabel>
        </Link>
      </div>
    </div>
  );
}

/**
 * Con hosting estático cada ruta dinámica necesita al menos una página. Mientras no
 * haya prendas publicadas se genera solo /tienda/proximamente/ (sin indexar).
 */
export const COMING_SOON = "proximamente";

/** Rutas estáticas: una ficha por prenda y una por cada color (URL compartible). */
export async function productParams(withColor: boolean) {
  const catalog = await getCatalog();
  const products = publishedProducts(catalog);
  if (!products.length) return withColor ? [{ slug: COMING_SOON, color: COMING_SOON }] : [{ slug: COMING_SOON }];
  if (!withColor) return products.map((p) => ({ slug: p.slug }));
  return products.flatMap((p) => p.colors.map((c) => ({ slug: p.slug, color: c.id })));
}

export async function productMetadata(slug: string, colorId?: string): Promise<Metadata> {
  if (slug === COMING_SOON) return { title: "Próximamente", robots: { index: false, follow: true } };
  const catalog = await getCatalog();
  const product = productBySlug(catalog, slug);
  if (!product) return { title: "Prenda no encontrada", robots: { index: false } };
  const color = colorOf(product, colorId);
  const image = getMedia(color.images[0]);
  const ogPath = image?.og ?? image?.jpg ?? null;
  const title = colorId ? `${product.name} · ${color.name}` : product.name;
  const description = `${product.summary} ${product.details.slice(0, 2).join(". ")}. ${product.colors.map((c) => c.name).join(" y ")}.`;
  return {
    title,
    description,
    // Las variantes de color apuntan a la ficha base como canónica.
    alternates: { canonical: absoluteUrl(productHref(product.slug)) },
    openGraph: {
      type: "website",
      url: absoluteUrl(productHref(product.slug, colorId)),
      title: `${title} · ${SITE.name}`,
      description,
      images: ogPath ? [{ url: absoluteUrl(ogPath), alt: image!.alt }] : undefined,
    },
  };
}

export async function ProductPage({ slug, colorId }: { slug: string; colorId?: string }) {
  if (slug === COMING_SOON) return <ComingSoon />;
  const catalog = await getCatalog();
  const product = productBySlug(catalog, slug);
  if (!product) notFound();
  if (colorId && !product.colors.some((c) => c.id === colorId)) notFound();
  const color = colorOf(product, colorId);

  // Datos estructurados: la oferta solo se publica con precio confirmado y con el drop abierto
  // (lo que se aparta no enseña precio en ningún lado, tampoco en Google).
  const price = priceOf(product, null, false);
  const forSale = price.cents !== null && !isPreview && !isUpcoming(dropOf(catalog, product));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProductGroup",
    name: product.name,
    description: product.description,
    brand: { "@type": "Brand", name: SITE.name },
    url: absoluteUrl(productHref(product.slug)),
    variesBy: ["https://schema.org/color", "https://schema.org/size"],
    material: product.details.find((d) => d.includes("algodón")),
    hasVariant: product.variants
      .filter((v) => v.status === "active")
      .map((v) => {
        const c = colorOf(product, v.colorId);
        const img = getMedia(c.images[0]);
        const availability = availabilityOf(v);
        return {
          "@type": "Product",
          name: `${product.name} · ${c.name} · ${v.size}`,
          sku: v.sku ?? undefined,
          color: c.name,
          size: v.size,
          image: img ? absoluteUrl(img.jpg) : undefined,
          offers:
            forSale && price.cents !== null
              ? {
                  "@type": "Offer",
                  priceCurrency: "MXN",
                  price: (price.cents / 100).toFixed(2),
                  availability:
                    availability === "sold_out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock",
                  url: absoluteUrl(productHref(product.slug, c.id)),
                }
              : undefined,
        };
      }),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <ProductView product={product} initialColorId={color.id} />
    </>
  );
}
