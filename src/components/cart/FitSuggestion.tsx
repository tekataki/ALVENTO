"use client";

import { Luz, luzDe } from "@/components/garment/Escenario";
import { Recorte } from "@/components/garment/Recorte";
import { useStore } from "@/components/store/StoreProvider";
import type { ResolvedCart } from "@/lib/cart/cart";
import { checkPurchasable, dropOf, priceOf, publishedProducts, variantsOfColor } from "@/lib/catalog/queries";
import type { Catalog, CategoryId, Product, ProductColor } from "@/lib/catalog/types";
import { formatMXN } from "@/lib/money";
import styles from "./FitSuggestion.module.css";

const PAIR: Partial<Record<CategoryId, CategoryId>> = { hoodies: "pants", pants: "hoodies" };

/** La otra mitad del conjunto: mismo drop y mismo color, si se puede pedir y no la llevas ya. */
function missingHalf(cart: ResolvedCart, catalog: Catalog, allowReference: boolean): { product: Product; color: ProductColor } | null {
  for (const line of cart.ready) {
    const want = PAIR[line.product.category];
    if (!want) continue;
    for (const product of publishedProducts(catalog)) {
      if (product.category !== want || product.dropId !== line.product.dropId) continue;
      const color = product.colors.find((c) => c.id === line.color.id);
      if (!color?.cutout) continue;
      if (cart.lines.some((l) => l.product.id === product.id && l.color.id === color.id)) continue;
      if (variantsOfColor(product, color.id).some((v) => checkPurchasable(catalog, product, v, allowReference).ok)) return { product, color };
    }
  }
  return null;
}

/** "Completa el conjunto": la prenda que combina y sus tallas; un toque y ya está en el carrito. */
export function FitSuggestion() {
  const { cart, catalog, allowReference, addToCart } = useStore();
  const match = missingHalf(cart, catalog, allowReference);
  if (!match?.color.cutout) return null;
  const { product, color } = match;
  const price = priceOf(product, null, allowReference).cents;

  return (
    <section className={styles.root} aria-labelledby="fit-cart-title" data-cart-enter data-testid="fit-suggestion">
      <div className={styles.stage}>
        <Luz tono={luzDe(dropOf(catalog, product))} />
        <Recorte id={color.cutout!.front} sizes="110px" className={styles.piece} />
      </div>
      <div className={styles.text}>
        <h3 id="fit-cart-title" className={styles.title}>
          Completa el conjunto
        </h3>
        <p className={styles.name}>
          {product.name}, {color.name.toLowerCase()}
          <span>{price !== null ? formatMXN(price) : "Por cotizar"}</span>
        </p>
        <div className={styles.sizes} role="group" aria-label={`Agregar ${product.name} en`}>
          {variantsOfColor(product, color.id).map((v) => {
            const ok = checkPurchasable(catalog, product, v, allowReference).ok;
            return (
              <button
                key={v.id}
                type="button"
                disabled={!ok}
                onClick={() => addToCart(v.id, 1)}
                aria-label={ok ? `Agregar ${product.name}, talla ${v.size}` : `Talla ${v.size}, agotada`}
                data-testid={`fit-cart-${v.size}`}
              >
                {v.size}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
