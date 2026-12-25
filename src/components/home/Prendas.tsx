"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { publishedProducts } from "@/lib/catalog/queries";
import type { Drop, Edit } from "@/lib/catalog/types";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./Prendas.module.css";

type View = "prenda" | Edit;

const VIEWS: Array<{ id: View; label: string }> = [
  { id: "prenda", label: "La prenda" },
  { id: "ella", label: "Puesta en ella" },
  { id: "el", label: "Puesta en él" },
];

/**
 * Portada · prendas a la venta (#prendas). El estudio de las fotos se vuelve la pared de la
 * sección: el nombre del drop va pintado atrás y las prendas flotan enfrente.
 */
export function Prendas({ drop }: { drop: Drop | null }) {
  const { catalog } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const [view, setView] = useState<View>("prenda");
  const items = publishedProducts(catalog)
    .filter((p) => (drop ? p.dropId === drop.id : true))
    .flatMap((product) => product.colors.map((color) => ({ product, color })));
  const code = drop?.code ?? "ALVENTO";

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        const wall = root?.querySelector("[data-pared]");
        const grid = root?.querySelector("[data-prendas]");
        if (!root || !wall || !grid) return;
        // El letrero se queda atrás: baja más lento que las prendas y da profundidad.
        gsap.fromTo(
          wall,
          { yPercent: -16 },
          { yPercent: 26, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.4 } },
        );
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  if (!items.length) {
    return (
      <section id="prendas" className={styles.section} aria-labelledby="prendas-title">
        <div className={`container ${styles.empty}`} data-testid="catalog-empty">
          <h2 id="prendas-title" className="titulo">
            Las prendas se publican pronto.
          </h2>
          <p>Estamos confirmando precios, tallas y existencias. Aquí van a aparecer en cuanto se puedan pedir.</p>
          <Link href="/#registro" className="btn">
            Avísame cuando salgan
          </Link>
        </div>
      </section>
    );
  }

  return (
    <section ref={rootRef} id="prendas" className={styles.section} aria-labelledby="prendas-title">
      <div className={`container ${styles.inner}`}>
        <header className={styles.head}>
          <h2 id="prendas-title" className="sr-only">
            {code}, prendas disponibles
          </h2>
          <p className={styles.lead}>
            <span>Toca tu talla</span> <span>y se va a tu carrito.</span>
          </p>
          <div className={styles.views} role="group" aria-label="Cómo quieres ver las prendas">
            {VIEWS.map((v) => (
              <button key={v.id} type="button" className={styles.view} aria-pressed={view === v.id} data-testid={`view-${v.id}`} onClick={() => setView(v.id)}>
                {v.label}
              </button>
            ))}
          </div>
        </header>

        <div className={styles.shelf}>
          <div className={styles.wall} aria-hidden="true">
            <span data-pared>{code}</span>
          </div>
          <ul className={styles.grid} data-prendas="" id="coleccion">
          {items.map(({ product, color }, i) => (
            <li key={`${product.id}-${color.id}`} className={styles.cell}>
              <ProductCard product={product} color={color} index={i} bare entrance photo={view === "prenda" ? null : (color.edits?.[view] ?? null)} />
            </li>
          ))}
          </ul>
        </div>

        <div className={styles.foot}>
          <Link href="/tienda/" className="arrow-link">
            <span className="link-wind">Ver toda la tienda</span>
            <ArrowIcon className="btn__arrow" />
          </Link>
        </div>
      </div>
    </section>
  );
}
