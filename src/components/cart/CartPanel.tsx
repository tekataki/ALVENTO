"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon, CopyIcon, InfoIcon, WhatsAppIcon } from "@/components/ui/icons";
import type { ResolvedLine } from "@/lib/cart/cart";
import type { Catalog } from "@/lib/catalog/types";
import { canPayByCard } from "@/lib/checkout/card";
import { formatMXN } from "@/lib/money";
import { gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { CardPay } from "./CardPay";
import { CartEmpty } from "./CartEmpty";
import { CartLineItem } from "./CartLineItem";
import { CartSent } from "./CartSent";
import { Entrega } from "./Entrega";
import { FitSuggestion } from "./FitSuggestion";
import { PromoField } from "./PromoField";
import { RollNumber } from "./RollNumber";
import { settle } from "./settle";
import { useCheckout } from "./useCheckout";
import styles from "./CartPanel.module.css";

const pieces = (n: number) => (n === 1 ? "pieza" : "piezas");
/** El renglón conserva su identidad al cambiar de talla (addedAt no cambia). */
const keyOf = (item: ResolvedLine) => `${item.product.id}:${item.color.id}:${item.line.addedAt || item.variant.id}`;
const lineSelector = (key: string) => `[data-line="${CSS.escape(key)}"]`;

/** Lo apartado, por drop: "Apartados del Drop 002". */
function reserveGroups(reserves: ResolvedLine[], drops: Catalog["drops"]) {
  const groups = new Map<string, { id: string; title: string; lines: ResolvedLine[] }>();
  for (const item of reserves) {
    const id = item.product.dropId ?? "";
    const code = drops.find((d) => d.id === id)?.code;
    const group = groups.get(id) ?? { id, title: code ? `Apartados del ${code}` : "Apartados", lines: [] };
    group.lines.push(item);
    groups.set(id, group);
  }
  return [...groups.values()];
}

/**
 * Carrito (lateral en compu, hoja en celular). Un solo paso: revisar y enviar por WhatsApp.
 * Lo que se decide aquí queda a la mano (talla, cantidad, código) y lo opcional se ve como
 * opcional. Lo que se aparta del próximo drop va en su propio grupo y no mueve el total.
 * Al enviarlo, el panel enseña qué falta: darle enviar en el chat.
 */
export function CartPanel() {
  const { panel, closePanel, cart, notices, dismissNotice, lastRemoved, undoRemove, setQuantity, removeLine, catalog, hydrated, promoCode } = useStore();
  const open = panel === "cart";
  const checkout = useCheckout();
  const { order, message, whatsappUrl, copy, copyState } = checkout;

  // Cada apertura empieza en el carrito, sin aviso de deshacer.
  const [wasOpen, setWasOpen] = useState(open);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [sentFor, setSentFor] = useState<string | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setUndoId(null);
      setSentFor(null);
    }
  }

  const rootRef = useRef<HTMLDivElement>(null);
  /** Todos los renglones: los del pedido y los apartados. */
  const listRef = useRef<HTMLDivElement>(null);
  const undoButtonRef = useRef<HTMLButtonElement>(null);
  const focusUndo = useRef(false);
  const focusLine = useRef<string | null>(null);
  const knownLines = useRef<Set<string> | null>(null);

  const lineKeys = cart.lines.map(keyOf).join("|");
  const hasLines = hydrated && cart.lines.length > 0;
  const sent = hasLines && sentFor !== null && sentFor === message;
  // Los avisos de una prenda que ya no está en el carrito sobran.
  const visibleNotices = notices.filter((n) => !n.variantId || cart.lines.some((l) => l.variant.id === n.variantId));

  // ── Movimiento ────────────────────────────────────────────────────────────
  useGSAP(
    () => {
      if (!open) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const items = rootRef.current?.querySelectorAll("[data-cart-enter]");
        if (!items?.length) return;
        gsap.fromTo(items, { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "alvento", stagger: 0.05, delay: 0.1, clearProps: "transform,opacity" });
      });
    },
    { dependencies: [open], scope: rootRef, revertOnUpdate: true },
  );

  // Una prenda que llega con el panel abierto (Deshacer, "Completa el conjunto") abre su lugar.
  useGSAP(
    () => {
      const keys = lineKeys ? lineKeys.split("|") : [];
      const known = knownLines.current;
      knownLines.current = new Set(keys);
      if (!known || !open || prefersReducedMotion()) return;
      for (const key of keys) {
        if (known.has(key)) continue;
        const el = listRef.current?.querySelector<HTMLElement>(lineSelector(key));
        if (!el) continue;
        gsap.fromTo(
          el,
          { height: 0, opacity: 0, overflow: "hidden" },
          { height: "auto", opacity: 1, duration: 0.55, ease: "alvento", clearProps: "height,opacity,overflow" },
        );
      }
    },
    { dependencies: [lineKeys, open], scope: rootRef },
  );

  const { context } = useGSAP({ scope: rootRef });

  // La salida de una línea termina ~0.6 s después del toque: para entonces el carrito pudo
  // cambiar, así que se usa siempre el removeLine vigente.
  const removeLineRef = useRef(removeLine);
  useEffect(() => {
    removeLineRef.current = removeLine;
  });

  // ── Foco ──────────────────────────────────────────────────────────────────
  // Al quitar la línea que tenía el foco, pasa a "Deshacer" (solo con el panel abierto).
  useEffect(() => {
    if (!focusUndo.current) return;
    if (!open) {
      focusUndo.current = false;
      return;
    }
    if (!undoButtonRef.current) return;
    focusUndo.current = false;
    undoButtonRef.current.focus({ preventScroll: true });
  }, [lastRemoved, undoId, open]);

  // Al deshacer, el foco vuelve a la prenda restaurada.
  useEffect(() => {
    if (!focusLine.current) return;
    const link = listRef.current?.querySelector<HTMLElement>(`${lineSelector(focusLine.current)} a[href]:not([tabindex="-1"])`);
    if (!link) return;
    focusLine.current = null;
    link.focus();
  }, [lineKeys]);

  // ── Acciones ──────────────────────────────────────────────────────────────
  const close = () => closePanel();
  const navigateAway = () => closePanel({ restoreFocus: false });

  // Quitar: la línea se va hacia la derecha y colapsa; luego sale del carrito.
  const remove = (item: ResolvedLine) => {
    const el = listRef.current?.querySelector<HTMLElement>(lineSelector(keyOf(item))) ?? null;
    if (el?.hasAttribute("data-leaving")) return;
    const hadFocus = Boolean(el && el.contains(document.activeElement));
    const finish = () => {
      focusUndo.current = hadFocus;
      removeLineRef.current(item.variant.id);
      setUndoId(item.variant.id);
    };
    if (!el || prefersReducedMotion()) {
      finish();
      return;
    }
    el.setAttribute("data-leaving", "");
    const inner = el.querySelector<HTMLElement>("[data-line-inner]") ?? el;
    const done = settle(1200, finish);
    context.add(() => {
      gsap
        .timeline({ onComplete: done })
        .to(inner, { x: 60, rotation: 1.5, opacity: 0, duration: 0.28, ease: "power2.in" })
        .to(el, { height: 0, borderBottomColor: "transparent", overflow: "hidden", duration: 0.36, ease: "alvento-in-out" }, "-=0.04");
    });
  };

  const undo = () => {
    const back = lastRemoved?.line;
    focusLine.current = back ? (cart.lines.find((l) => l.variant.id === back.variantId) ? null : lineKeyOfRemoved(back.variantId, back.addedAt)) : null;
    undoRemove();
    setUndoId(null);
  };

  const lineKeyOfRemoved = (variantId: string, addedAt: number) => {
    for (const product of catalog.products) {
      const variant = product.variants.find((v) => v.id === variantId);
      if (variant) return `${product.id}:${variant.colorId}:${addedAt || variantId}`;
    }
    return null;
  };

  // Ocultar el aviso no deja el foco en el vacío: pasa al botón de cerrar del panel.
  const hideUndo = (event: MouseEvent<HTMLButtonElement>) => {
    if (event.currentTarget.parentElement?.contains(document.activeElement)) {
      rootRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    }
    setUndoId(null);
  };

  // El enlace abre WhatsApp solo; la confirmación espera un instante para no quitar el
  // enlace de la página antes de que el navegador lo siga.
  const onSend = () => {
    window.setTimeout(() => setSentFor(message), 420);
  };

  // ── Resumen ───────────────────────────────────────────────────────────────
  const units = cart.units;
  const orderLines = cart.lines.filter((l) => !l.reserve);
  const groups = reserveGroups(cart.reserves, catalog.drops);
  const blockedCount = orderLines.length - cart.ready.length;
  /** Solo se aparta: no hay total, envío ni factura de qué hablar. */
  const reserveOnly = cart.reserves.length > 0 && cart.ready.length === 0;
  const discount = order?.discount ?? null;
  const total = order?.estimatedTotalCents ?? null;
  const quoteUnits = order?.quoteUnits ?? 0;
  const priced = cart.subtotalCents - (discount?.amountCents ?? 0);
  const undoVisible = Boolean(!sent && lastRemoved && undoId !== null && lastRemoved.line.variantId === undoId);

  const renderLine = (item: ResolvedLine) => (
    <CartLineItem
      key={keyOf(item)}
      lineKey={keyOf(item)}
      item={item}
      onQuantity={(qty) => setQuantity(item.variant.id, qty)}
      onRemove={() => remove(item)}
      onNavigate={navigateAway}
    />
  );

  return (
    <Sheet open={open} onClose={close} labelledBy="cart-title" placement="side" testId="cart-panel" className={styles.panel}>
      <div ref={rootRef} className={styles.root}>
        <header className={styles.head}>
          <h2 id="cart-title" className={styles.title}>
            {sent ? "Falta un toque" : "Tu carrito"}
          </h2>
          <p className={styles.count} data-testid="cart-count">
            {hydrated && units > 0 && !sent ? (
              <>
                <RollNumber value={units} /> {pieces(units)}
              </>
            ) : null}
          </p>
          <button type="button" className={`icon-btn ${styles.close}`} aria-label="Cerrar carrito" onClick={close} data-autofocus>
            <CloseIcon />
          </button>
        </header>

        {sent ? (
          <CartSent checkout={checkout} reserveOnly={reserveOnly} onBack={() => setSentFor(null)} onNavigate={navigateAway} />
        ) : (
          <>
            <div className={styles.body} data-cart-scroll data-undo={undoVisible ? "" : undefined}>
              {!hydrated ? (
                <p className={styles.loading} role="status">
                  Cargando tu carrito…
                </p>
              ) : null}

              {visibleNotices.length ? (
                <ul className={styles.notices} aria-label="Cambios en tu carrito">
                  {visibleNotices.map((n) => (
                    <li key={n.id} className={styles.notice}>
                      <InfoIcon size={19} />
                      <span>{n.message}</span>
                      <button type="button" onClick={() => dismissNotice(n.id)} aria-label="Descartar aviso">
                        <CloseIcon size={17} />
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}

              {hydrated && !hasLines ? <CartEmpty onNavigate={navigateAway} /> : null}

              {hasLines ? (
                <>
                  <div ref={listRef}>
                    {orderLines.length ? (
                      <ul className={styles.lines} aria-label="Prendas en tu carrito">
                        {orderLines.map(renderLine)}
                      </ul>
                    ) : null}

                    {blockedCount > 0 ? (
                      <p className={styles.blocked}>
                        <InfoIcon size={17} />
                        {blockedCount === 1 ? "Una prenda no se puede pedir y no va en tu pedido." : `${blockedCount} prendas no se pueden pedir y no van en tu pedido.`}
                      </p>
                    ) : null}

                    {groups.map((group) => (
                      <section key={group.id} className={styles.reserves} aria-labelledby={`apartados-${group.id}`} data-solo={orderLines.length ? undefined : ""} data-testid="cart-reserves">
                        <div className={styles.reservesHead} data-cart-enter>
                          <Estrella className={styles.star} />
                          <h3 id={`apartados-${group.id}`}>{group.title}</h3>
                          <p>Sin pagar nada. Te avisamos cuando salgan.</p>
                        </div>
                        <ul className={styles.lines}>{group.lines.map(renderLine)}</ul>
                      </section>
                    ))}
                  </div>

                  <FitSuggestion />

                  {/* Sin precio no hay qué descontar: el código solo se ve si ya venía puesto. */}
                  {reserveOnly && !promoCode ? null : (
                    <div className={styles.block} data-cart-enter>
                      <PromoField onNavigate={navigateAway} />
                    </div>
                  )}

                  <div className={styles.block} data-cart-enter>
                    <Entrega reserveOnly={reserveOnly} />
                  </div>
                </>
              ) : null}

              {hasLines && !reserveOnly ? (
                <dl className={styles.sums} data-cart-enter>
                  <div>
                    <dt>Subtotal</dt>
                    <dd>{cart.subtotalCents === 0 && quoteUnits > 0 ? "Por cotizar" : <RollNumber value={formatMXN(cart.subtotalCents)} compare={cart.subtotalCents} testId="cart-subtotal" />}</dd>
                  </div>
                  {discount ? (
                    <div data-testid="cart-discount">
                      <dt>Código {discount.code}</dt>
                      <dd>
                        −<RollNumber value={formatMXN(discount.amountCents)} compare={discount.amountCents} />
                      </dd>
                    </div>
                  ) : null}
                  {quoteUnits > 0 ? (
                    <div data-testid="cart-quote-units">
                      <dt>Por cotizar</dt>
                      <dd>
                        {quoteUnits} {pieces(quoteUnits)}
                      </dd>
                    </div>
                  ) : null}
                  {cart.reserveUnits > 0 ? (
                    <div data-testid="cart-reserve-units">
                      <dt>Apartados</dt>
                      <dd>
                        {cart.reserveUnits} {pieces(cart.reserveUnits)}, sin pagar hoy
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt>Envío</dt>
                    <dd>Te lo decimos por WhatsApp</dd>
                  </div>
                </dl>
              ) : null}
            </div>

            {undoVisible && lastRemoved ? (
              <div className={styles.undoDock}>
                <div className={styles.undo} data-testid="cart-undo">
                  <p>
                    Quitaste <strong>{lastRemoved.label}</strong>
                  </p>
                  <button ref={undoButtonRef} type="button" className={styles.undoButton} onClick={undo}>
                    Deshacer
                  </button>
                  <button type="button" className={styles.undoClose} onClick={hideUndo} aria-label="Ocultar este aviso">
                    <CloseIcon size={17} />
                  </button>
                </div>
              </div>
            ) : null}

            {hasLines ? (
              <footer className={styles.foot} data-cart-enter>
                {reserveOnly ? (
                  <p className={styles.reserveTotal} data-testid="cart-reserve-total">
                    Apartas {cart.reserveUnits} {pieces(cart.reserveUnits)}
                    <span>Hoy no pagas nada</span>
                  </p>
                ) : (
                  <div className={styles.total}>
                    <p className={styles.totalLabel}>
                      {quoteUnits > 0 && priced > 0 ? "Total por ahora" : "Total"}
                      <span>{quoteUnits > 0 ? `+ envío y ${quoteUnits} por cotizar` : "+ envío"}</span>
                    </p>
                    <p className={styles.totalValue}>
                      {discount ? (
                        <s>
                          <span className="sr-only">Antes </span>
                          {formatMXN(cart.subtotalCents)}
                        </s>
                      ) : null}
                      {order && (total !== null || priced > 0) ? (
                        <RollNumber value={formatMXN(total ?? priced)} compare={total ?? priced} testId="cart-total" />
                      ) : (
                        <span className={styles.pending} data-testid="cart-total">
                          {order ? "Por cotizar" : "—"}
                        </span>
                      )}
                    </p>
                  </div>
                )}

                <CardPay order={order} />

                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn btn--lg btn--block ${canPayByCard(order) ? "btn--ghost" : ""} ${styles.cta}`}
                    onClick={onSend}
                    data-testid="whatsapp-checkout"
                  >
                    <WhatsAppIcon size={23} />
                    {reserveOnly ? "Apartar por WhatsApp" : "Enviar pedido por WhatsApp"}
                    <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  </a>
                ) : (
                  <button type="button" className={`btn btn--lg btn--block ${styles.cta}`} disabled={!order} onClick={() => void copy()} data-testid="copy-order">
                    <CopyIcon size={20} />
                    {copyState === "copied" ? "Pedido copiado" : "Copiar mi pedido"}
                  </button>
                )}

                <p className={styles.fine}>
                  {!order
                    ? "Ninguna prenda de tu carrito se puede pedir por ahora."
                    : !whatsappUrl
                      ? "WhatsApp se activa cuando ALVENTO confirme su número. Mientras, copia tu pedido."
                      : reserveOnly
                        ? "Cuando salgan te escribimos con su precio y tú decides."
                        : canPayByCard(order)
                          ? "Con tarjeta pagas en la página segura de Stripe. Por WhatsApp te confirmamos y ahí quedamos en el pago."
                          : "Todavía no pagas nada: te confirmamos todo por el chat. Pago con tarjeta, muy pronto."}
                </p>
              </footer>
            ) : null}
          </>
        )}
      </div>
    </Sheet>
  );
}
