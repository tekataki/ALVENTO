import type { Metadata } from "next";
import Link from "next/link";
import fundido from "@/components/catalog/Fundido.module.css";
import { Photo } from "@/components/Photo";
import { ScrollScene } from "@/components/story/ScrollScene";
import { ArrowIcon } from "@/components/ui/icons";
import { getCatalog } from "@/lib/catalog";
import { dropOf, lookProducts, publishedProducts } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { productHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";
import styles from "./lookbook.module.css";

export const metadata: Metadata = {
  title: "Así se ven puestos",
  description: "Hoodies y pants de ALVENTO puestos, en estudio y en la calle. Toca una foto para ver la prenda.",
  alternates: { canonical: absoluteUrl("/lookbook/") },
  openGraph: { url: absoluteUrl("/lookbook/"), images: [{ url: absoluteUrl("/og/look-calle-negro.jpg") }] },
};

/** /lookbook: las prendas puestas. Cada foto lleva a lo que trae la persona. */
export default async function LookbookPage() {
  const catalog = await getCatalog();
  // Lo que ya se vende y, al final, las piezas del próximo drop (su foto puesta es la última).
  const looks = [
    ...catalog.lookbook.map((l) => ({ id: l.id, image: l.image, items: lookProducts(catalog, l.products) })),
    ...publishedProducts(catalog)
      .filter((p) => dropOf(catalog, p)?.status !== "live")
      .map((product) => ({ id: product.id, image: product.colors[0]!.images.at(-1) ?? "", items: [{ product, color: product.colors[0]! }] })),
  ].filter((l) => getMedia(l.image));

  return (
    <ScrollScene className={styles.page} aria-labelledby="looks-title">
      <div className="container">
        <h1 id="looks-title" className={styles.title}>
          Así se ven puestos
        </h1>
        <ul className={styles.grid}>
          {looks.map((look, i) => {
            const { items } = look;
            return (
              <li key={look.id} className={styles.look} data-reveal={i > 2 ? "" : undefined}>
                <Photo id={look.image} sizes="(max-width: 599px) 100vw, (max-width: 1099px) 48vw, 32vw" priority={i < 2} className={`${styles.picture} ${fundido.fundido}`} imgClassName={styles.img} />
                {items.length ? (
                  <p className={styles.items}>
                    {items.map(({ product, color }) => (
                      <Link key={product.id} href={productHref(product.slug, color.id)}>
                        {product.name}, {color.name.toLowerCase()}
                        <ArrowIcon size={16} />
                      </Link>
                    ))}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </ScrollScene>
  );
}
