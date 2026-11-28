"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { ArrowIcon, CloseIcon } from "@/components/ui/icons";
import { colorOf, productById } from "@/lib/catalog/queries";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import { ProductGallery } from "./ProductGallery";
import { VariantPicker } from "./VariantPicker";
import styles from "./QuickView.module.css";

/**
 * Vista rápida desde el catálogo. La foto viaja desde la miniatura hasta el panel
 * (FLIP con un clon dentro del <dialog> para no recortarla); con movimiento
 * reducido solo aparece. Siempre ofrece la ficha completa para elegir otra variante.
 */
export function QuickView() {
  const { panel, closePanel, quickView, catalog } = useStore();
  const open = panel === "quickview" && quickView !== null;
  const product = quickView ? productById(catalog, quickView.productId) : null;
  const [colorId, setColorId] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const activeColor = product ? colorOf(product, colorId ?? quickView?.colorId) : null;

  // Reinicia el color cuando se abre otra prenda.
  const target = quickView ? `${quickView.productId}:${quickView.colorId}` : "";
  const [lastTarget, setLastTarget] = useState(target);
  if (target !== lastTarget) {
    setLastTarget(target);
    setColorId(null);
    setChanged(false);
  }

  useEffect(() => {
    if (!open || !quickView?.sourceImage || prefersReducedMotion()) return;
    const source = quickView.sourceImage.querySelector("img") ?? quickView.sourceImage;
    const dialog = rootRef.current?.closest("dialog");
    const main = rootRef.current?.querySelector<HTMLImageElement>("[data-gallery-main]");
    if (!(source instanceof HTMLImageElement) || !dialog || !main) return;

    const from = source.getBoundingClientRect();
    const to = main.getBoundingClientRect();
    if (!from.width || !to.width) return;

    const clone = document.createElement("img");
    clone.src = source.currentSrc || source.src;
    clone.alt = "";
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, {
      position: "fixed",
      left: `${to.left}px`,
      top: `${to.top}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
      objectFit: "cover",
      objectPosition: getComputedStyle(main).objectPosition,
      zIndex: "5",
      pointerEvents: "none",
      transformOrigin: "0 0",
      borderRadius: "2px",
    });
    dialog.appendChild(clone);
    gsap.set(main, { opacity: 0 });
    const tl = gsap.timeline({
      onComplete: () => {
        gsap.set(main, { opacity: 1 });
        clone.remove();
      },
    });
    tl.fromTo(
      clone,
      {
        x: from.left - to.left,
        y: from.top - to.top,
        scaleX: from.width / to.width,
        scaleY: from.height / to.height,
      },
      { x: 0, y: 0, scaleX: 1, scaleY: 1, duration: 0.62, ease: "alvento-in-out" },
    );
    return () => {
      tl.kill();
      clone.remove();
      gsap.set(main, { opacity: 1 });
    };
  }, [open, quickView]);

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="quickview-title" placement="center" className={styles.panel} testId="quick-view">
      {product && activeColor ? (
        <div ref={rootRef} className={styles.grid}>
          <div className={styles.media}>
            <ProductGallery
              key={activeColor.id}
              images={activeColor.images}
              productName={product.name}
              colorName={activeColor.name}
              variant="quick"
              animateIn={changed}
            />
          </div>
          <div className={styles.side}>
            <div className={styles.top}>
              <p className="label muted">Vista rápida</p>
              <button type="button" className="icon-btn" aria-label="Cerrar vista rápida" onClick={() => closePanel()} data-autofocus>
                <CloseIcon />
              </button>
            </div>
            <div className={styles.scroll}>
              <VariantPicker
                product={product}
                colorId={activeColor.id}
                onColorChange={(c) => {
                  setColorId(c);
                  setChanged(true);
                }}
                compact
                headingLevel="h2"
                titleId="quickview-title"
              />
              <Link
                href={productHref(product.slug, activeColor.id)}
                className={styles.full}
                onClick={() => closePanel({ restoreFocus: false })}
              >
                Ver ficha completa <ArrowIcon />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <h2 id="quickview-title" className="sr-only">
          Vista rápida
        </h2>
      )}
    </Sheet>
  );
}
