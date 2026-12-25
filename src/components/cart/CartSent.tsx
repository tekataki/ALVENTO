"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowUpRightIcon, CheckIcon, CopyIcon } from "@/components/ui/icons";
import { TicketPreview } from "./TicketPreview";
import type { useCheckout } from "./useCheckout";
import styles from "./CartSent.module.css";

/**
 * Después de tocar "Enviar pedido": WhatsApp ya se abrió con el mensaje escrito y solo falta
 * que la persona le dé enviar. Se imprime su ticket y quedan las salidas por si algo falló.
 */
export function CartSent({ checkout, onBack, onNavigate }: { checkout: ReturnType<typeof useCheckout>; onBack: () => void; onNavigate: () => void }) {
  const { clearCart, announce } = useStore();
  const { message, whatsappUrl, copy, copyState } = checkout;
  const leadRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    leadRef.current?.focus({ preventScroll: true });
  }, []);

  const finish = () => {
    clearCart();
    announce("Pedido enviado. Tu carrito quedó vacío.");
    onNavigate();
  };

  return (
    <>
      <div className={styles.body} data-testid="cart-sent" data-cart-scroll>
        <p ref={leadRef} tabIndex={-1} className={styles.lead}>
          Dale enviar en WhatsApp. Ahí te confirmamos existencias, envío y cómo pagar.
        </p>
        <TicketPreview message={message} autoSelect={copyState === "error"} />
        <div className={styles.links}>
          {whatsappUrl ? (
            <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
              No se abrió, intentar otra vez <ArrowUpRightIcon size={16} />
              <span className="sr-only"> (se abre en otra pestaña)</span>
            </a>
          ) : null}
          <button type="button" onClick={() => void copy()} disabled={copyState === "copying"} data-testid="copy-ticket">
            {copyState === "copied" ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
            {copyState === "copied" ? "Pedido copiado" : copyState === "error" ? "Selecciónalo y cópialo" : "Copiar mi pedido"}
          </button>
        </div>
      </div>
      <footer className={styles.foot}>
        <button type="button" className="btn btn--lg btn--block" onClick={finish} data-testid="sent-done">
          <CheckIcon size={20} /> Ya lo mandé
        </button>
        <button type="button" className={styles.back} onClick={onBack} data-testid="sent-back">
          Cambiar mi pedido
        </button>
      </footer>
    </>
  );
}
