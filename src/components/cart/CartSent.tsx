"use client";

import { useEffect, useRef } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, CopyIcon, WhatsAppIcon } from "@/components/ui/icons";
import { TicketPreview } from "./TicketPreview";
import type { useCheckout } from "./useCheckout";
import styles from "./CartSent.module.css";

/**
 * Después de tocar "Enviar pedido": WhatsApp ya se abrió con el mensaje escrito y solo falta
 * que la persona toque enviar. Se imprime su ticket; el botón grande regresa al chat, que es
 * lo que falta, y "Ya lo mandé" vacía el carrito.
 */
export function CartSent({
  checkout,
  reserveOnly,
  onBack,
  onNavigate,
}: {
  checkout: ReturnType<typeof useCheckout>;
  /** Solo se apartó: se avisa cuando salgan, no hay existencias ni envío que confirmar. */
  reserveOnly: boolean;
  onBack: () => void;
  onNavigate: () => void;
}) {
  const { clearCart, announce } = useStore();
  const { message, whatsappUrl, copy, copyState } = checkout;
  const leadRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    leadRef.current?.focus({ preventScroll: true });
  }, []);

  const finish = () => {
    clearCart();
    announce(reserveOnly ? "Apartado enviado. Tu carrito quedó vacío." : "Pedido enviado. Tu carrito quedó vacío.");
    onNavigate();
  };

  return (
    <>
      <div className={styles.body} data-testid="cart-sent" data-cart-scroll>
        <p ref={leadRef} tabIndex={-1} className={styles.lead}>
          {reserveOnly
            ? "Tu apartado ya está escrito en WhatsApp. Toca enviar y te avisamos en cuanto salgan."
            : "Tu pedido ya está escrito en WhatsApp. Toca enviar y ahí te confirmamos existencias, envío y cómo pagar."}
        </p>
        <TicketPreview message={message} autoSelect={copyState === "error"} />
        <div className={styles.links}>
          <button type="button" onClick={() => void copy()} disabled={copyState === "copying"} data-testid="copy-ticket">
            {copyState === "copied" ? <CheckIcon size={17} /> : <CopyIcon size={17} />}
            {copyState === "copied" ? "Copiado" : copyState === "error" ? "Selecciónalo y cópialo" : "Copiar el mensaje"}
          </button>
          <button type="button" onClick={onBack} data-testid="sent-back">
            {reserveOnly ? "Cambiar lo que aparto" : "Cambiar mi pedido"}
          </button>
        </div>
      </div>
      <footer className={styles.foot}>
        {whatsappUrl ? (
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className={`btn btn--lg btn--block ${styles.open}`} data-testid="sent-open">
            <WhatsAppIcon size={23} /> Abrir WhatsApp
            <span className="sr-only"> (se abre en otra pestaña)</span>
          </a>
        ) : null}
        <button type="button" className={whatsappUrl ? "btn btn--ghost btn--lg btn--block" : "btn btn--lg btn--block"} onClick={finish} data-testid="sent-done">
          <CheckIcon size={20} /> Ya lo mandé
        </button>
      </footer>
    </>
  );
}
