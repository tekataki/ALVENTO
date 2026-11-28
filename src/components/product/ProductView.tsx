"use client";

import Link from "next/link";
import { useRef, useState, type CSSProperties } from "react";
import { CampaignTile } from "@/components/catalog/CampaignTile";
import { ProductCard } from "@/components/catalog/ProductCard";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, ChevronDownIcon, ReceiptIcon, ScissorsIcon, ShieldIcon, TruckIcon } from "@/components/ui/icons";
import { colorOf, dropOf, publishedProducts } from "@/lib/catalog/queries";
import type { Product } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import { productHref } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { MaterialsBlock } from "./MaterialsBlock";
import { ProductGallery } from "./ProductGallery";
import { VariantPicker } from "./VariantPicker";
import styles from "./ProductView.module.css";

export function ProductView({ product, initialColorId }: { product: Product; initialColorId: string }) {
  const { catalog } = useStore();
  const [colorId, setColorId] = useState(initialColorId);
  const [changed, setChanged] = useState(false);
  const galleryRef = useRef<HTMLDivElement>(null);
  const color = colorOf(product, colorId);
  const category = catalog.categories.find((c) => c.id === product.category);
  const drop = dropOf(catalog, product);
  const { shipping, returns } = catalog.settings;

  // "Completa el look": la otra prenda (primero en el mismo color) y luego el otro color de esta.
  const others = publishedProducts(catalog).filter((p) => p.id !== product.id);
  const related = [
    ...others.flatMap((p) =>
      [...p.colors].sort((a, b) => Number(b.id === color.id) - Number(a.id === color.id)).map((c) => ({ product: p, color: c })),
    ),
    ...product.colors.filter((c) => c.id !== color.id).map((c) => ({ product, color: c })),
  ];
  const tileSpan = related.length % 4 === 0 ? 0 : 4 - (related.length % 4);

  const onColorChange = (next: string) => {
    setColorId(next);
    setChanged(true);
    // URL compartible del color elegido, sin recargar.
    try {
      window.history.replaceState(window.history.state, "", `${BASE_PATH}${productHref(product.slug, next)}`);
    } catch {
      /* sin History API: la ficha sigue funcionando */
    }
  };

  // La foto activa de la galería vuela al carrito (o la miniatura de la barra fija).
  const fly = (source: Element | null) => {
    void flyToCart(source ?? galleryRef.current?.querySelector("[data-gallery-active]") ?? null);
  };

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        <nav aria-label="Ruta" className={styles.crumbs}>
          <ol>
            <li>
              <Link href="/tienda/">Tienda</Link>
            </li>
            {category ? (
              <li>
                <Link href={`/tienda/?categoria=${category.id}`}>{category.label}</Link>
              </li>
            ) : null}
            <li aria-current="page">{product.name}</li>
          </ol>
        </nav>

        <div ref={galleryRef} className={styles.gallery}>
          <ProductGallery
            key={color.id}
            images={color.images}
            productName={product.name}
            colorName={color.name}
            priority={!changed}
            animateIn={changed}
          />
        </div>

        {/* Región (no <aside>): aquí vive el <h1> de la ficha, no es contenido complementario. */}
        <section className={styles.info} aria-label="Comprar">
          <div className={styles.sticky}>
            <VariantPicker product={product} colorId={color.id} onColorChange={onColorChange} onFly={fly} stickyBar>
              <MaterialsBlock />
            </VariantPicker>

            <div className={styles.accordions}>
              <details className={styles.acc} open>
                <summary className={styles.summary}>
                  <span className={styles.accIcon} aria-hidden="true">
                    <ScissorsIcon size={18} />
                  </span>
                  <span>Detalles</span>
                  <ChevronDownIcon className={styles.chev} aria-hidden="true" />
                </summary>
                <div className={styles.accBody}>
                  <p>{product.description}</p>
                  <ul className={styles.list}>
                    {product.details.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              </details>
              <details className={styles.acc}>
                <summary className={styles.summary}>
                  <span className={styles.accIcon} aria-hidden="true">
                    <ShieldIcon size={18} />
                  </span>
                  <span>Cuidados</span>
                  <ChevronDownIcon className={styles.chev} aria-hidden="true" />
                </summary>
                <div className={styles.accBody}>
                  <ul className={styles.list}>
                    {product.care.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              </details>
              <details className={styles.acc}>
                <summary className={styles.summary}>
                  <span className={styles.accIcon} aria-hidden="true">
                    <TruckIcon size={18} />
                  </span>
                  <span>Envíos, cambios y factura</span>
                  <ChevronDownIcon className={styles.chev} aria-hidden="true" />
                </summary>
                <div className={styles.accBody}>
                  <p>
                    {shipping.summary}
                    {shipping.status !== "confirmed" ? " (Por confirmar.)" : ""}
                  </p>
                  <p>
                    {returns.summary}
                    {returns.status !== "confirmed" ? " (Por confirmar.)" : ""}
                  </p>
                  <p className={styles.note}>
                    <ReceiptIcon size={18} aria-hidden="true" />
                    <span>Tu pedido sale como ticket por WhatsApp. ¿Necesitas factura? Márcalo en el carrito.</span>
                  </p>
                </div>
              </details>
            </div>
          </div>
        </section>
      </div>

      {related.length ? (
        <section className={styles.related} aria-labelledby="related-title" data-buy-bar-stop>
          <div className={styles.relatedHead}>
            <div className={styles.relatedHeading}>
              <p className="eyebrow">{drop ? `También en el ${drop.code}` : "También en la tienda"}</p>
              <h2 id="related-title" className={styles.relatedTitle}>
                Completa el look.
              </h2>
            </div>
            <Link href="/tienda/" className="arrow-link">
              <span className="link-wind">Ver toda la tienda</span>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
          <ul className={styles.relatedRow}>
            {related.map(({ product: p, color: c }) => (
              <li key={`${p.id}-${c.id}`} className={styles.relatedItem}>
                {/* La fila ya se desliza de lado en móvil: sin galería deslizable anidada. */}
                <ProductCard product={p} color={c} swipe={false} sizes="(max-width: 599px) 64vw, (max-width: 899px) 40vw, 25vw" />
              </li>
            ))}
            {tileSpan ? (
              <li className={styles.relatedTile} style={{ "--span": tileSpan } as CSSProperties}>
                <CampaignTile
                  href="/tienda/"
                  image="campana-campo"
                  eyebrow={drop?.code ?? "ALVENTO"}
                  title="Hecho para moverte."
                  text="Toda la colección en un solo lugar."
                  cta="Ver tienda"
                  testId="related-tile"
                />
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
