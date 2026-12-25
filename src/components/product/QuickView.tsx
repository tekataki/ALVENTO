"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Escenario } from "@/components/garment/Escenario";
import type { GarmentHandle } from "@/components/garment/Garment";
import { Photo } from "@/components/Photo";
import { useStore, type QuickViewTarget } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { ArrowIcon, CloseIcon } from "@/components/ui/icons";
import { colorOf, dropOf, productById } from "@/lib/catalog/queries";
import { flyToCart } from "@/lib/fly-to-cart";
import { productHref } from "@/lib/routes";
import { BuyBox } from "./BuyBox";
import styles from "./QuickView.module.css";

/**
 * Vista rápida: tocas una prenda en la foto del hero y aparece girando, con su talla y su
 * botón. Para verla completa está la ficha.
 */
export function QuickView() {
  const { panel, closePanel, quickView, catalog } = useStore();
  const open = panel === "quickview" && quickView !== null;
  const product = quickView ? productById(catalog, quickView.productId) : null;
  const stageRef = useRef<GarmentHandle>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Cada apertura empieza limpia (openQuickView crea un objeto nuevo); volver de la guía de
  // tallas conserva el mismo objeto y, con él, lo elegido.
  const [seen, setSeen] = useState<QuickViewTarget | null>(null);
  const [session, setSession] = useState(0);
  const [colorId, setColorId] = useState<string | null>(null);
  if (quickView !== seen) {
    setSeen(quickView);
    setSession((s) => s + 1);
    setColorId(null);
  }

  const color = product ? colorOf(product, colorId ?? quickView?.colorId) : null;
  const cutout = color?.cutout ?? null;

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="quickview-title" placement="center" className={styles.panel} testId="quick-view">
      {product && color ? (
        <div ref={rootRef} className={styles.grid}>
          <button type="button" className={styles.close} aria-label="Cerrar" onClick={() => closePanel()} data-autofocus>
            <CloseIcon />
          </button>
          {cutout ? (
            <Escenario
              key={`${session}-${color.id}`}
              ref={stageRef}
              className={styles.stage}
              front={cutout.front}
              back={cutout.back}
              home={color.images[0] === cutout.back ? "back" : "front"}
              alt={`${product.name}, ${color.name}`}
              label={`${product.name}, ${color.name}`}
              sizes="(max-width: 767px) 92vw, 460px"
              wall={dropOf(catalog, product)?.code.match(/\d+/)?.[0]}
              priority
            />
          ) : (
            <Photo id={color.images[0] ?? ""} sizes="(max-width: 767px) 92vw, 460px" className={styles.stage} />
          )}
          <div className={styles.side}>
            <BuyBox
              key={session}
              product={product}
              colorId={color.id}
              onColorChange={setColorId}
              onAdded={() => void flyToCart(stageRef.current?.visible() ?? rootRef.current?.querySelector("img"), { host: rootRef.current?.closest("dialog") ?? null })}
              headingLevel="h2"
              titleId="quickview-title"
            />
            <Link href={productHref(product.slug, color.id)} className={`arrow-link ${styles.full}`} onClick={() => closePanel({ restoreFocus: false })}>
              <span className="link-wind">Ver más fotos y detalles</span>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
        </div>
      ) : (
        <h2 id="quickview-title" className="sr-only">
          Prenda
        </h2>
      )}
    </Sheet>
  );
}
