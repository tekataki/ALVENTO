"use client";

import Link from "next/link";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { publishedProducts } from "@/lib/catalog/queries";
import type { Drop } from "@/lib/catalog/types";
import styles from "./Prendas.module.css";
import { Vitrina, type Pieza } from "./Vitrina";

/**
 * Portada · la ropa (#prendas). Un drop abajo del otro, en el mismo formato: el que ya está a la
 * venta y el que viene, que se aparta sin pagar.
 */
export function Prendas({ drop, next }: { drop: Drop | null; next: Drop | null }) {
  const { catalog } = useStore();
  const piezas = (d: Drop | null): Pieza[] =>
    publishedProducts(catalog)
      .filter((p) => (d ? p.dropId === d.id : !next || p.dropId !== next.id))
      .flatMap((product) => product.colors.filter((c) => c.cutout).map((color) => ({ product, color })));
  const ahora = piezas(drop);
  const luego = next ? piezas(next) : [];

  if (!ahora.length) {
    return (
      <section id="prendas" className={`container ${styles.empty}`} aria-labelledby="prendas-title" data-testid="catalog-empty">
        <h2 id="prendas-title" className="titulo">
          Las prendas se publican pronto.
        </h2>
        <p>Estamos confirmando precios, tallas y existencias. Aquí van a aparecer en cuanto se puedan pedir.</p>
        <Link href="/#registro" className="btn">
          Avísame cuando salgan
        </Link>
      </section>
    );
  }

  return (
    <div className={styles.pared}>
      <Vitrina id="prendas" letrero={drop?.code ?? "ALVENTO"} ayuda="Arrástrala para girarla. Toca tu talla y es tuya." items={ahora} luz="pared" />
      {luego.length ? <Vitrina id="prendas-002" letrero={next!.code} ayuda="Toca tu talla y apártala por WhatsApp. No pagas nada." items={luego} luz="tarde" apartar /> : null}
      <p className={styles.foot}>
        <Link href="/tienda/" className="arrow-link">
          <span className="link-wind">Ver toda la tienda</span>
          <ArrowIcon className="btn__arrow" />
        </Link>
      </p>
    </div>
  );
}
