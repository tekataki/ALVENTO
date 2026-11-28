"use client";

import { useEffect, useRef, useState } from "react";
import { CartPanel } from "@/components/cart/CartPanel";
import { Photo } from "@/components/Photo";
import { QuickView } from "@/components/product/QuickView";
import { SizeGuideDialog } from "@/components/product/SizeGuideDialog";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, BagIcon, CheckIcon, CloseIcon } from "@/components/ui/icons";
import { lineLabel } from "@/lib/cart/cart";
import { colorOf, findVariant, priceOf } from "@/lib/catalog/queries";
import type { Catalog } from "@/lib/catalog/types";
import { getMedia } from "@/lib/media";
import { formatMXN } from "@/lib/money";
import { headerCartButton } from "./Header";
import { StoryMenu } from "./StoryMenu";
import styles from "./Panels.module.css";

type ToastData = NonNullable<ReturnType<typeof useStore>["toast"]>;

/**
 * Prenda del aviso: por su variantId (lo pone addToCart); si falta, por la etiqueta de la
 * línea que trae el aviso ("Hoodie · Negro · M").
 */
function findAdded(catalog: Catalog, toast: ToastData) {
  if (toast.variantId) {
    const ref = findVariant(catalog, toast.variantId);
    if (ref) return ref;
  }
  const detail = toast.detail;
  for (const product of catalog.products) {
    for (const variant of product.variants) {
      const color = colorOf(product, variant.colorId);
      if (lineLabel(product, color, variant) === detail) return { product, color, variant };
    }
  }
  return null;
}

/** Paneles modales (uno a la vez) y la confirmación visual de "Añadido". */
export function Panels() {
  const { toast, dismissToast, openPanel, panel, catalog, allowReference } = useStore();

  // El aviso visible y su salida: se conserva el último mientras se desvanece
  // (estado ajustado durante el render, sin efectos).
  const incoming = toast && !panel ? toast : null;
  const [shown, setShown] = useState<{ toast: ToastData; leaving: boolean } | null>(null);
  if (incoming && shown?.toast !== incoming) {
    setShown({ toast: incoming, leaving: false });
  } else if (!incoming && shown && (panel ? true : !shown.leaving)) {
    // Con un panel abierto se retira al instante; si no, sale con su animación.
    setShown(panel ? null : { toast: shown.toast, leaving: true });
  }

  // Red de seguridad: si el navegador no dispara animationend, el aviso se retira igual.
  const leaving = shown?.leaving ?? false;
  const dockRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!leaving) return;
    // Si el foco estaba en el aviso (teclado), pasa al carrito del encabezado en vez de perderse en <body>.
    if (dockRef.current?.contains(document.activeElement)) headerCartButton()?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => setShown((s) => (s?.leaving ? null : s)), 450);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  const current = shown?.toast ?? null;
  const added = current ? findAdded(catalog, current) : null;
  // Primera foto que exista en el manifiesto de medios; si no hay, la bolsa.
  const image = added?.color.images.find((id) => getMedia(id) !== null) ?? null;
  const price = added ? priceOf(added.product, added.variant, allowReference) : null;
  const meta = added
    ? [added.color.name, `Talla ${added.variant.size}`, price && price.cents !== null ? formatMXN(price.cents) : "Por cotizar"].join(" · ")
    : null;

  // El aviso desaparece al abrir el carrito: el foco pasa antes al botón del encabezado para
  // que el <dialog> del carrito lo devuelva ahí al cerrarse (si no, cae en <body>).
  const viewCart = () => {
    const target = headerCartButton();
    target?.focus({ preventScroll: true });
    openPanel("cart", target);
  };

  return (
    <>
      <StoryMenu />
      <CartPanel />
      <QuickView />
      <SizeGuideDialog />
      {current && shown ? (
        <div ref={dockRef} className={styles.dock}>
          <div
            className={styles.toast}
            key={current.id}
            data-testid="toast"
            data-leaving={shown.leaving ? "" : undefined}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && shown.leaving) setShown(null);
            }}
          >
            <div className={styles.thumb} aria-hidden="true">
              {image ? (
                <Photo id={image} sizes="64px" alt="" className={styles.thumbPicture} imgClassName={styles.thumbImg} />
              ) : (
                <BagIcon size={24} className={styles.thumbIcon} />
              )}
              <span className={styles.check}>
                <CheckIcon size={12} />
              </span>
            </div>

            <div className={styles.text}>
              <p className={styles.title}>{current.title}</p>
              <p className={styles.name}>{added ? added.product.name : current.detail}</p>
              {meta ? <p className={styles.meta}>{meta}</p> : null}
            </div>

            <button
              type="button"
              className={`${styles.action} roll-host`}
              data-testid="toast-view-cart"
              onClick={viewCart}
            >
              <RollLabel>Ver carrito</RollLabel>
              <ArrowIcon size={14} className={styles.actionArrow} />
            </button>

            <button type="button" className={styles.close} onClick={dismissToast} aria-label="Cerrar aviso" data-testid="toast-close">
              <CloseIcon size={18} />
            </button>

            <span className={styles.timer} aria-hidden="true" />
          </div>
        </div>
      ) : null}
    </>
  );
}
