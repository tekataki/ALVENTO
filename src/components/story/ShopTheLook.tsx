import Link from "next/link";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import { homeLookIds, lookSpots } from "@/data/lookbook";
import { lookStory } from "@/data/story";
import { lookProducts, priceOf } from "@/lib/catalog/queries";
import type { Catalog } from "@/lib/catalog/types";
import { getMedia } from "@/lib/media";
import { formatMXN } from "@/lib/money";
import { CATALOG_HREF, productHref } from "@/lib/routes";
import { isPreview } from "@/lib/site";
import { LookGallery, type LookItem, type LookView } from "./LookGallery";
import styles from "./ShopTheLook.module.css";

/**
 * Resuelve los looks contra el catálogo: cada punto solo aparece si la prenda tiene
 * ficha publicada (lookProducts). Precio confirmado (o de referencia en vista previa)
 * o "Por cotizar".
 */
function resolveLooks(catalog: Catalog): LookView[] {
  return catalog.lookbook.flatMap((look) => {
    const media = getMedia(look.image);
    if (!media) return [];
    const resolved = lookProducts(catalog, look.products);
    const spots = lookSpots[look.id] ?? [];
    const items: LookItem[] = resolved.flatMap(({ product, color }) => {
      const spot = spots.find((s) => s.productId === product.id && s.colorId === color.id);
      if (!spot) return [];
      const price = priceOf(product, null, isPreview);
      return [
        {
          key: `${look.id}-${product.slug}-${color.id}`,
          productId: product.id,
          colorId: color.id,
          name: product.name,
          colorName: color.name,
          href: productHref(product.slug, color.id),
          thumb: color.images[0] ?? null,
          priceText: price.cents === null ? "Por cotizar" : formatMXN(price.cents),
          reference: price.status === "reference",
          x: spot.x,
          y: spot.y,
        },
      ];
    });
    return [{ id: look.id, title: look.title, caption: look.caption, image: look.image, ratio: `${media.width} / ${media.height}`, items }];
  });
}

/**
 * Shop the look. En la portada: 1–2 looks grandes con puntos sobre cada prenda (se
 * omite si ninguna prenda está publicada). En /lookbook/ (variant "page"): todos los
 * looks y el <h1> de la página; sin prendas publicadas queda como lookbook editorial.
 */
export function ShopTheLook({ catalog, variant = "home" }: { catalog: Catalog; variant?: "home" | "page" }) {
  const all = resolveLooks(catalog);
  const looks = variant === "home" ? all.filter((l) => homeLookIds.includes(l.id) && l.items.length > 0) : all;
  if (!looks.length && variant === "home") return null;
  const shoppable = looks.some((l) => l.items.length > 0);
  const Heading = variant === "page" ? "h1" : "h2";

  return (
    <section id="shop-the-look" className={`section section--sand ${styles.section}`} data-variant={variant} aria-labelledby="look-title">
      <div className="container">
        <div className={styles.layout}>
          <header className={styles.intro}>
            <p className={`eyebrow ${styles.kicker}`}>{lookStory.kicker}</p>
            <Heading id="look-title" className={styles.title}>
              {lookStory.title}
            </Heading>
            <p className={styles.text}>
              {shoppable ? (
                <>
                  <span className={styles.hintDot} aria-hidden="true" />
                  {lookStory.text}
                </>
              ) : (
                "Así se llevan las piezas del DROP 001."
              )}
            </p>
            {variant === "home" ? (
              <Link href="/lookbook/" className={`arrow-link ${styles.all}`} data-testid="look-all">
                <span className="link-wind">Ver todos los looks</span>
                <ArrowIcon className="btn__arrow" />
              </Link>
            ) : null}
          </header>

          {looks.length ? <LookGallery looks={looks} variant={variant} /> : null}
        </div>

        {variant === "page" ? (
          <div className={styles.pageCta}>
            <p className={`serif ${styles.pageCtaText}`}>¿Ya elegiste dirección?</p>
            <Link href={CATALOG_HREF} className="btn btn--lg" data-magnetic>
              <RollLabel>Ver toda la colección</RollLabel>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
