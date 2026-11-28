"use client";

import { CartPanel } from "@/components/cart/CartPanel";
import { QuickView } from "@/components/product/QuickView";
import { SizeGuideDialog } from "@/components/product/SizeGuideDialog";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, CloseIcon } from "@/components/ui/icons";
import { MobileMenu } from "./MobileMenu";
import styles from "./Panels.module.css";

/** Paneles modales (uno a la vez) y la confirmación visual de "Añadido". */
export function Panels() {
  const { toast, dismissToast, openPanel, panel } = useStore();
  return (
    <>
      <MobileMenu />
      <CartPanel />
      <QuickView />
      <SizeGuideDialog />
      {toast && !panel ? (
        <div className={styles.toast} key={toast.id} data-testid="toast">
          <CheckIcon />
          <div className={styles.toastText}>
            <p className={styles.toastTitle}>{toast.title}</p>
            <p className={styles.toastDetail}>{toast.detail}</p>
          </div>
          <button type="button" className={styles.toastAction} onClick={(e) => openPanel("cart", e.currentTarget)}>
            Ver carrito
          </button>
          <button type="button" className={styles.toastClose} onClick={dismissToast} aria-label="Cerrar aviso">
            <CloseIcon size={18} />
          </button>
        </div>
      ) : null}
    </>
  );
}
