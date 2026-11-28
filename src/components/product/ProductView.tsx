"use client";

import Link from "next/link";
import { useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { colorOf } from "@/lib/catalog/queries";
import type { Product } from "@/lib/catalog/types";
import { productHref } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { ProductGallery } from "./ProductGallery";
import { VariantPicker } from "./VariantPicker";
import styles from "./ProductView.module.css";

export function ProductView({ product, initialColorId }: { product: Product; initialColorId: string }) {
  const { catalog } = useStore();
  const [colorId, setColorId] = useState(initialColorId);
  const [changed, setChanged] = useState(false);
  const color = colorOf(product, colorId);
  const category = catalog.categories.find((c) => c.id === product.category);
  const { shipping, returns } = catalog.settings;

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

  return (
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

      <div className={styles.gallery}>
        <ProductGallery
          key={color.id}
          images={color.images}
          productName={product.name}
          colorName={color.name}
          priority={!changed}
          animateIn={changed}
        />
      </div>

      <aside className={styles.info} aria-label="Comprar">
        <div className={styles.sticky}>
          <VariantPicker product={product} colorId={color.id} onColorChange={onColorChange} />

          <div className={styles.details}>
            <details open>
              <summary>Detalles y materiales</summary>
              <p>{product.description}</p>
              <ul>
                {product.details.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>
            <details>
              <summary>Cuidado</summary>
              <ul>
                {product.care.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
            </details>
            <details>
              <summary>Envíos y cambios</summary>
              <p>
                {shipping.summary}
                {shipping.status !== "confirmed" ? " (Por confirmar.)" : ""}
              </p>
              <p>
                {returns.summary}
                {returns.status !== "confirmed" ? " (Por confirmar.)" : ""}
              </p>
            </details>
          </div>
        </div>
      </aside>
    </div>
  );
}
