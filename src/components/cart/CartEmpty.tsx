"use client";

import Link from "next/link";
import { Luz, luzDe } from "@/components/garment/Escenario";
import { Recorte } from "@/components/garment/Recorte";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { checkPurchasable, dropOf, publishedProducts } from "@/lib/catalog/queries";
import { findPromo, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { productHref } from "@/lib/routes";
import styles from "./CartEmpty.module.css";

/** Carrito vacío: las prendas que sí se pueden pedir, colgadas, y a dónde ir. */
export function CartEmpty({ onNavigate }: { onNavigate: () => void }) {
  const { catalog, allowReference, promoCode } = useStore();
  const promo = findPromo(promoCode);
  const items = publishedProducts(catalog)
    .flatMap((product) => product.colors.map((color) => ({ product, color })))
    .filter(({ product, color }) => color.cutout && product.variants.some((v) => v.colorId === color.id && checkPurchasable(catalog, product, v, allowReference).ok))
    .slice(0, 4);

  return (
    <div className={styles.empty} data-testid="cart-empty">
      <p className={styles.title} data-cart-enter>
        Está vacío. Toca tu talla en cualquier prenda y aquí aparece.
      </p>

      {promo ? (
        <p className={styles.promo} data-cart-enter>
          Tu código <strong>{promo.code}</strong> ya está listo: {promo.percent} % menos{promo.athlete ? ` y apoyas a ${promo.athlete.name}` : ""}.
        </p>
      ) : null}

      {items.length ? (
        <ul className={styles.rack} data-cart-enter>
          {items.map(({ product, color }) => (
            <li key={`${product.id}:${color.id}`} data-testid="cart-suggestion">
              <Link href={productHref(product.slug, color.id)} onClick={onNavigate}>
                <span className={styles.stage}>
                  <Luz tono={luzDe(dropOf(catalog, product))} />
                  <Recorte id={color.cutout!.front} sizes="220px" className={styles.piece} />
                </span>
                <span>
                  {product.name}, {color.name.toLowerCase()}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}

      <div className={styles.actions} data-cart-enter>
        <Link href="/#prendas" className="btn btn--lg btn--block" onClick={onNavigate} data-testid="cart-explore">
          Ver las prendas
          <ArrowIcon className="btn__arrow" />
        </Link>
        {promo ? null : (
          <Link href="/#registro" className={styles.invite} onClick={onNavigate} data-testid="cart-empty-signup">
            Quiero {SIGNUP_PROMO.percent} % en mi primera compra
          </Link>
        )}
      </div>
    </div>
  );
}
