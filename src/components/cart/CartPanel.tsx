"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { ArrowIcon, ChatIcon, CheckIcon, CloseIcon, CopyIcon, InfoIcon } from "@/components/ui/icons";
import { Flip, gsap, prefersReducedMotion } from "@/lib/motion";
import { formatMXN } from "@/lib/money";
import { CATALOG_HREF } from "@/lib/routes";
import { CartLineItem } from "./CartLineItem";
import { useCheckout } from "./useCheckout";
import styles from "./CartPanel.module.css";

export function CartPanel() {
  const store = useStore();
  const { panel, closePanel, cart, notices, dismissNotice, lastRemoved, undoRemove, setQuantity, removeLine, catalog, hydrated } =
    store;
  const open = panel === "cart";
  const { message, whatsappUrl, copy, copyState, order } = useCheckout();
  const [showSummary, setShowSummary] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  const summaryRef = useRef<HTMLTextAreaElement>(null);

  const captureFlip = () => {
    const items = listRef.current?.querySelectorAll("[data-flip-id]");
    if (items?.length && !prefersReducedMotion()) flipState.current = Flip.getState(items);
  };

  // La lista se recompone con Flip al cambiar cantidades o eliminar.
  useLayoutEffect(() => {
    const state = flipState.current;
    flipState.current = null;
    if (!state || !listRef.current) return;
    Flip.from(state, {
      targets: listRef.current.querySelectorAll("[data-flip-id]"),
      duration: 0.45,
      ease: "alvento",
      absolute: false,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.35 }),
    });
  }, [cart.lines.length, lastRemoved]);

  const remove = (variantId: string, el: HTMLElement | null) => {
    if (!el || prefersReducedMotion()) {
      captureFlip();
      removeLine(variantId);
      return;
    }
    gsap.to(el, {
      opacity: 0,
      x: 28,
      duration: 0.2,
      ease: "power2.in",
      onComplete: () => {
        gsap.set(el, { clearProps: "opacity,transform" });
        captureFlip();
        removeLine(variantId);
      },
    });
  };

  const changeQty = (variantId: string, qty: number) => {
    captureFlip();
    setQuantity(variantId, qty);
  };

  const units = cart.units;
  const blockedCount = cart.lines.length - cart.ready.length;

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="cart-title" placement="side" testId="cart-panel">
      <header className={styles.head}>
        <div>
          <h2 id="cart-title" className={styles.title}>
            Carrito
          </h2>
          <p className={`${styles.count} muted`} aria-live="polite">
            {units === 0 ? "Sin piezas" : `${units} ${units === 1 ? "pieza" : "piezas"}`}
          </p>
        </div>
        <button type="button" className="icon-btn" aria-label="Cerrar carrito" onClick={() => closePanel()} data-autofocus>
          <CloseIcon />
        </button>
      </header>

      <div className={styles.body}>
        {!hydrated ? (
          <p className={styles.loading} role="status">
            Cargando tu carrito…
          </p>
        ) : null}

        {notices.length ? (
          <ul className={styles.notices} aria-label="Cambios en tu carrito">
            {notices.map((n) => (
              <li key={n.id} className={styles.notice}>
                <InfoIcon />
                <span>{n.message}</span>
                <button type="button" className={styles.noticeClose} onClick={() => dismissNotice(n.id)} aria-label="Descartar aviso">
                  <CloseIcon size={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : null}

        {lastRemoved ? (
          <div className={styles.undo} role="status">
            <span>Quitaste {lastRemoved.label}.</span>
            <button type="button" className="link" onClick={() => { captureFlip(); undoRemove(); }}>
              Deshacer
            </button>
          </div>
        ) : null}

        {hydrated && cart.lines.length === 0 ? (
          <div className={styles.empty}>
            <p className={styles.emptyTitle}>Tu carrito está vacío.</p>
            <p className="muted">Elige talla y color en la colección; aquí verás tu selección.</p>
            <Link href={CATALOG_HREF} className="btn btn--lg" onClick={() => closePanel({ restoreFocus: false })}>
              Ver colección <ArrowIcon />
            </Link>
          </div>
        ) : (
          <ul ref={listRef} className={styles.lines}>
            {cart.lines.map((item) => (
              <CartLineItem
                key={item.variant.id}
                item={item}
                onQuantity={(qty) => changeQty(item.variant.id, qty)}
                onRemove={() => remove(item.variant.id, listRef.current?.querySelector<HTMLElement>(`[data-flip-id="${item.variant.id}"]`) ?? null)}
                onNavigate={() => closePanel({ restoreFocus: false })}
              />
            ))}
          </ul>
        )}
      </div>

      {cart.lines.length > 0 ? (
        <footer className={styles.foot}>
          <dl className={styles.totals}>
            <div>
              <dt>Subtotal</dt>
              <dd data-testid="cart-subtotal">{formatMXN(cart.subtotalCents)}</dd>
            </div>
            <div className={styles.shipping}>
              <dt>Envío</dt>
              <dd>Pendiente de calcular</dd>
            </div>
          </dl>
          {blockedCount > 0 ? (
            <p className={styles.footNote}>
              {blockedCount === 1 ? "Una prenda no se puede pedir" : `${blockedCount} prendas no se pueden pedir`} y no cuenta en el subtotal.
            </p>
          ) : null}
          <p className={styles.footNote}>
            Es una solicitud: la tienda confirma existencias, envío y pago antes de cobrar.
          </p>

          <div className={styles.actions}>
            {whatsappUrl ? (
              <a className="btn btn--lg btn--block" href={whatsappUrl} target="_blank" rel="noopener noreferrer" data-testid="whatsapp-checkout">
                <ChatIcon /> Continuar por WhatsApp
              </a>
            ) : null}
            <button
              type="button"
              className={`btn btn--lg btn--block ${whatsappUrl ? "btn--ghost" : ""}`}
              onClick={async () => {
                const ok = await copy();
                if (!ok) {
                  setShowSummary(true);
                  window.requestAnimationFrame(() => summaryRef.current?.select());
                }
              }}
              disabled={!order || copyState === "copying"}
              data-testid="copy-summary"
            >
              {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}
              {copyState === "copying" ? "Copiando…" : copyState === "copied" ? "Resumen copiado" : "Copiar resumen"}
            </button>
            <p className="sr-only" role="status">
              {copyState === "copied" ? "Resumen copiado al portapapeles." : copyState === "error" ? "No se pudo copiar el resumen." : ""}
            </p>
          </div>

          {!whatsappUrl ? (
            <p className={styles.channel}>
              <InfoIcon size={16} />
              {catalog.settings.whatsapp.status === "confirmed"
                ? "No pudimos preparar el enlace de WhatsApp. Copia tu resumen."
                : "WhatsApp se activa cuando ALVENTO confirme su número oficial. Mientras, copia tu resumen."}
            </p>
          ) : (
            <p className={styles.channel}>
              <InfoIcon size={16} />
              Tú envías el mensaje desde tu WhatsApp. Tu carrito se queda guardado aquí.
            </p>
          )}

          {copyState === "error" ? (
            <p className={styles.error} role="alert">
              No pudimos copiar automáticamente. Selecciona el texto del resumen y cópialo.
            </p>
          ) : null}

          <details className={styles.summary} open={showSummary} onToggle={(e) => setShowSummary((e.target as HTMLDetailsElement).open)}>
            <summary>Ver resumen</summary>
            <textarea ref={summaryRef} readOnly value={message} rows={9} aria-label="Resumen de la solicitud" />
          </details>
        </footer>
      ) : null}
    </Sheet>
  );
}
