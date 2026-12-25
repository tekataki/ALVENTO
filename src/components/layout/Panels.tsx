"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { CartPanel } from "@/components/cart/CartPanel";
import { Recorte } from "@/components/garment/Recorte";
import { Photo } from "@/components/Photo";
import { SizeGuideDialog } from "@/components/product/SizeGuideDialog";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, CloseIcon, InfoIcon } from "@/components/ui/icons";
import { findVariant } from "@/lib/catalog/queries";
import { getMedia } from "@/lib/media";
import { headerCartButton } from "./Header";
import { StoryMenu } from "./StoryMenu";
import styles from "./Panels.module.css";

type ToastData = NonNullable<ReturnType<typeof useStore>["toast"]>;

/** Paneles modales (uno a la vez) y el aviso de lo que acaba de entrar al carrito. */
export function Panels() {
  const { toast, dismissToast, openPanel, panel, catalog, cart, setQuantity } = useStore();

  // El aviso visible y su salida: se conserva el último mientras se desvanece
  // (estado ajustado durante el render, sin efectos).
  const pathname = usePathname();
  // En la ficha, el botón de compra ya dice que quedó y lleva al carrito.
  const enFicha = /\/tienda\/[^/]+/.test(pathname);
  const incoming = toast && !panel && !(enFicha && toast.kind === "added") ? toast : null;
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
  const added = current?.variantId ? findVariant(catalog, current.variantId) : null;

  // El aviso desaparece al abrir el carrito: el foco pasa antes al botón del encabezado para
  // que el <dialog> del carrito lo devuelva ahí al cerrarse (si no, cae en <body>).
  const viewCart = () => {
    const target = headerCartButton();
    target?.focus({ preventScroll: true });
    openPanel("cart", target);
  };

  /** Tocar una talla agrega: si fue sin querer, se quita esa pieza desde aquí mismo. */
  const undoAdd = () => {
    const line = added ? cart.lines.find((l) => l.variant.id === added.variant.id) : null;
    headerCartButton()?.focus({ preventScroll: true });
    if (line) setQuantity(line.variant.id, line.line.quantity - 1);
    dismissToast();
  };

  return (
    <>
      <StoryMenu />
      <CartPanel />
      <SizeGuideDialog />
      {current && shown ? (
        <div ref={dockRef} className={styles.dock}>
          <div
            className={styles.toast}
            key={current.id}
            data-testid="toast"
            data-kind={current.kind}
            data-leaving={shown.leaving ? "" : undefined}
            onAnimationEnd={(e) => {
              if (e.target === e.currentTarget && shown.leaving) setShown(null);
            }}
          >
            <div className={styles.thumb} aria-hidden="true">
              {current.kind === "note" ? (
                <InfoIcon size={26} />
              ) : added?.color.cutout ? (
                <Recorte id={added.color.cutout.front} sizes="72px" className={styles.piece} />
              ) : added && getMedia(added.color.images[0]) ? (
                <Photo id={added.color.images[0]!} sizes="72px" alt="" className={styles.photo} />
              ) : (
                <Emblema className={styles.emblem} />
              )}
              {current.kind === "added" ? (
                <span className={styles.check}>
                  <CheckIcon size={13} />
                </span>
              ) : null}
            </div>

            <div className={styles.text}>
              <p className={styles.title}>{current.title}</p>
              <p className={styles.meta}>{added ? `${added.product.name}, ${added.color.name.toLowerCase()}, talla ${added.variant.size}` : current.detail}</p>
            </div>

            {current.kind === "note" ? null : (
              <div className={styles.actions}>
                <button type="button" className={styles.action} data-testid="toast-view-cart" onClick={viewCart}>
                  {current.reserve ? "Apartarla" : "Ver carrito"}
                </button>
                {current.kind === "added" ? (
                  <button type="button" className={styles.undo} data-testid="toast-undo" onClick={undoAdd}>
                    Deshacer
                  </button>
                ) : null}
              </div>
            )}

            <button type="button" className={styles.close} onClick={dismissToast} aria-label="Cerrar aviso" data-testid="toast-close">
              <CloseIcon size={18} />
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}
