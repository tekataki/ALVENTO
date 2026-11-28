"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { Sheet } from "@/components/ui/Sheet";
import {
  ArrowUpRightIcon,
  BagIcon,
  ChatIcon,
  CheckIcon,
  ChevronDownIcon,
  CloseIcon,
  CopyIcon,
  InfoIcon,
  ReceiptIcon,
  TagIcon,
  TrashIcon,
  TruckIcon,
  WhatsAppIcon,
} from "@/components/ui/icons";
import { gsap, MOTION_OK, prefersReducedMotion, useGSAP } from "@/lib/motion";
import { formatMXN } from "@/lib/money";
import { CartEmpty } from "./CartEmpty";
import { CartLineItem } from "./CartLineItem";
import { InvoiceSwitch } from "./InvoiceSwitch";
import { PromoField } from "./PromoField";
import { RollNumber } from "./RollNumber";
import { settle } from "./settle";
import { TicketPreview } from "./TicketPreview";
import { useCheckout } from "./useCheckout";
import styles from "./CartPanel.module.css";

const pieces = (n: number) => (n === 1 ? "pieza" : "piezas");
const lineSelector = (id: string) => `[data-line="${CSS.escape(id)}"]`;
const SENT_MESSAGE = "Abrimos WhatsApp con tu ticket. Solo falta que lo envíes.";

/**
 * Panel del carrito (lateral en escritorio, hoja inferior en móvil).
 * Líneas con stepper e iconos, cupón, factura, resumen con total estimado y salida
 * principal: "Enviar pedido por WhatsApp" con el ticket (que también se puede ver
 * y copiar). Entrada con stagger, líneas que colapsan al quitarlas y números que ruedan.
 */
export function CartPanel() {
  const { panel, closePanel, cart, notices, dismissNotice, lastRemoved, undoRemove, setQuantity, removeLine, catalog, hydrated } =
    useStore();
  const open = panel === "cart";
  const { order, message, whatsappUrl, copy, copyState } = useCheckout();

  // Estado de cada apertura: el ticket empieza cerrado y sin aviso de deshacer.
  const [session, setSession] = useState(0);
  const [wasOpen, setWasOpen] = useState(open);
  const [ticketOpen, setTicketOpen] = useState(false);
  const [undoId, setUndoId] = useState<string | null>(null);
  const [sentFor, setSentFor] = useState<string | null>(null);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setSession((s) => s + 1);
      setTicketOpen(false);
      setUndoId(null);
      setSentFor(null);
    }
  }

  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const bagRef = useRef<HTMLSpanElement>(null);
  const ticketSlotRef = useRef<HTMLDivElement>(null);
  const undoButtonRef = useRef<HTMLButtonElement>(null);
  const focusUndo = useRef(false);
  const focusLine = useRef<string | null>(null);
  const knownLines = useRef<Set<string> | null>(null);
  const previousUnits = useRef(cart.units);
  const ticketClosing = useRef(false);

  const lineIds = cart.lines.map((l) => l.variant.id).join("|");
  const hasLines = hydrated && cart.lines.length > 0;
  // Avisos de reconciliación vigentes: los de una prenda que ya no está en el carrito sobran.
  const visibleNotices = notices.filter((n) => !n.variantId || cart.lines.some((l) => l.variant.id === n.variantId));

  // ── Movimiento ────────────────────────────────────────────────────────────
  // Entrada: las líneas y bloques suben en cascada mientras el panel se desliza.
  useGSAP(
    () => {
      if (!open) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const items = rootRef.current?.querySelectorAll("[data-cart-enter]");
        if (items?.length) {
          gsap.fromTo(
            items,
            { y: 22, opacity: 0 },
            { y: 0, opacity: 1, duration: 0.62, ease: "alvento", stagger: 0.045, delay: 0.12, clearProps: "transform,opacity" },
          );
        }
        if (bagRef.current) {
          gsap.fromTo(
            bagRef.current,
            { rotate: -16, scale: 0.6 },
            { rotate: 0, scale: 1, duration: 0.8, delay: 0.18, ease: "back.out(2.2)", clearProps: "transform" },
          );
        }
      });
    },
    { dependencies: [open], scope: rootRef, revertOnUpdate: true },
  );

  // Una línea que vuelve (Deshacer) se despliega en su lugar.
  useGSAP(
    () => {
      const ids = lineIds ? lineIds.split("|") : [];
      const known = knownLines.current;
      knownLines.current = new Set(ids);
      if (!known || !open || prefersReducedMotion()) return;
      for (const id of ids) {
        if (known.has(id)) continue;
        const el = listRef.current?.querySelector<HTMLElement>(lineSelector(id));
        if (!el) continue;
        gsap.fromTo(
          el,
          { height: 0, opacity: 0, overflow: "hidden" },
          { height: "auto", opacity: 1, duration: 0.5, ease: "alvento", clearProps: "height,opacity,overflow" },
        );
      }
    },
    { dependencies: [lineIds, open], scope: rootRef },
  );

  // La bolsa del encabezado salta cuando cambia el número de piezas.
  useGSAP(
    () => {
      const before = previousUnits.current;
      previousUnits.current = cart.units;
      if (!open || before === cart.units || !bagRef.current || prefersReducedMotion()) return;
      gsap.fromTo(
        bagRef.current,
        { y: 0, scale: 1 },
        { keyframes: { y: [0, -5, 0], scale: [1, 1.1, 1] }, duration: 0.5, ease: "power2.out", clearProps: "transform" },
      );
    },
    { dependencies: [cart.units, open], scope: rootRef },
  );

  // Contexto para las animaciones de eventos (se revierten si el panel se desmonta).
  const { context } = useGSAP({ scope: rootRef });

  // La salida de una línea termina ~0.6 s después del toque: para entonces el carrito
  // pudo cambiar (otra línea quitada), así que se usa siempre el removeLine vigente y
  // el índice que guarda Deshacer es el correcto.
  const removeLineRef = useRef(removeLine);
  useEffect(() => {
    removeLineRef.current = removeLine;
  });

  // ── Foco ──────────────────────────────────────────────────────────────────
  // Al quitar la línea que tenía el foco, el foco pasa a "Deshacer" (solo con el panel
  // abierto: si se cerró durante la animación, el foco ya volvió al encabezado).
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

  // Al deshacer, el foco vuelve al nombre de la prenda restaurada.
  useEffect(() => {
    const id = focusLine.current;
    if (!id) return;
    const link = listRef.current?.querySelector<HTMLElement>(`${lineSelector(id)} a[href]:not([tabindex="-1"])`);
    if (!link) return;
    focusLine.current = null;
    link.focus();
  }, [lineIds]);

  // ── Acciones ──────────────────────────────────────────────────────────────
  const close = () => closePanel();
  const navigateAway = () => closePanel({ restoreFocus: false });

  // Quitar: la línea se va hacia la derecha y colapsa; luego sale del carrito.
  const remove = (variantId: string) => {
    const el = listRef.current?.querySelector<HTMLElement>(lineSelector(variantId)) ?? null;
    if (el?.hasAttribute("data-leaving")) return;
    const hadFocus = Boolean(el && el.contains(document.activeElement));
    const finish = () => {
      focusUndo.current = hadFocus;
      removeLineRef.current(variantId);
      setUndoId(variantId);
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
        .to(inner, { x: 44, opacity: 0, duration: 0.26, ease: "power2.in" })
        .to(el, { height: 0, borderBottomColor: "transparent", overflow: "hidden", duration: 0.34, ease: "alvento-in-out" }, "-=0.04");
    });
  };

  const undo = () => {
    focusLine.current = lastRemoved?.line.variantId ?? null;
    undoRemove();
    setUndoId(null);
  };

  // Ocultar el aviso no deja el foco en el vacío: si estaba dentro (en "Deshacer" o en
  // la X), pasa al botón de cerrar del panel.
  const hideUndo = (event: MouseEvent<HTMLButtonElement>) => {
    const toast = event.currentTarget.parentElement;
    if (toast?.contains(document.activeElement)) {
      rootRef.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus({ preventScroll: true });
    }
    setUndoId(null);
  };

  const toggleTicket = () => {
    if (!ticketOpen) {
      setTicketOpen(true);
      return;
    }
    const el = ticketSlotRef.current?.firstElementChild;
    if (!(el instanceof HTMLElement) || prefersReducedMotion()) {
      setTicketOpen(false);
      return;
    }
    if (ticketClosing.current) return;
    ticketClosing.current = true;
    const done = settle(900, () => {
      ticketClosing.current = false;
      setTicketOpen(false);
    });
    context.add(() => {
      gsap.to(el, { height: 0, opacity: 0, overflow: "hidden", duration: 0.34, ease: "power2.inOut", onComplete: done });
    });
  };

  const copyTicket = async () => {
    const ok = await copy();
    // Sin portapapeles: se abre el ticket con el texto seleccionado para copiarlo a mano.
    if (!ok) setTicketOpen(true);
  };

  // "Picarle" al botón de WhatsApp: ráfaga desde el punto de toque, el icono gira y
  // la flecha sale volando. El enlace abre WhatsApp en otra pestaña igual que siempre.
  const onSend = (event: MouseEvent<HTMLAnchorElement>) => {
    setSentFor(message);
    if (prefersReducedMotion()) return;
    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();
    const fromKeyboard = event.detail === 0;
    const x = fromKeyboard ? rect.width / 2 : event.clientX - rect.left;
    const y = fromKeyboard ? rect.height / 2 : event.clientY - rect.top;
    const size = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y)) * 2;
    const ripple = document.createElement("span");
    ripple.className = styles.ripple ?? "";
    ripple.setAttribute("aria-hidden", "true");
    // Invisible de inicio: si los cuadros no avanzan, no queda un círculo pintado.
    Object.assign(ripple.style, {
      width: `${size}px`,
      height: `${size}px`,
      left: `${x - size / 2}px`,
      top: `${y - size / 2}px`,
      opacity: "0",
      transform: "scale(0)",
    });
    button.appendChild(ripple);
    const cleanup = settle(1400, () => ripple.remove());
    const icon = button.querySelector("[data-send-icon]");
    const arrow = button.querySelector("[data-send-arrow]");
    context.add(() => {
      gsap.fromTo(ripple, { scale: 0, opacity: 0.34 }, { scale: 1, opacity: 0, duration: 0.8, ease: "power2.out", onComplete: cleanup });
      if (icon) gsap.fromTo(icon, { rotate: -20, scale: 0.6 }, { rotate: 0, scale: 1, duration: 0.7, ease: "back.out(2.6)", clearProps: "transform" });
      if (arrow) {
        gsap
          .timeline()
          .to(arrow, { x: 18, y: -18, opacity: 0, duration: 0.22, ease: "power2.in" })
          .set(arrow, { x: -14, y: 14 })
          .to(arrow, { x: 0, y: 0, opacity: 1, duration: 0.48, ease: "alvento", clearProps: "transform,opacity" });
      }
    });
  };

  // ── Datos del resumen ─────────────────────────────────────────────────────
  const units = cart.units;
  const blockedCount = cart.lines.length - cart.ready.length;
  const discount = order?.discount ?? null;
  const estimated = order?.estimatedTotalCents ?? null;
  const quoteUnits = order?.quoteUnits ?? 0;
  const undoVisible = Boolean(lastRemoved && undoId !== null && lastRemoved.line.variantId === undoId);
  // Sin mensaje (ninguna prenda se puede pedir) no hay ticket que mostrar.
  const ticketShown = ticketOpen && Boolean(message);
  const sent = sentFor !== null && sentFor === message;
  const subtotalLabel = cart.subtotalCents === 0 && quoteUnits > 0 ? "—" : formatMXN(cart.subtotalCents);
  const copyLabel =
    copyState === "copying"
      ? "Copiando…"
      : copyState === "copied"
        ? "Ticket copiado"
        : copyState === "error"
          ? "No se pudo copiar"
          : "Copiar ticket";
  const unavailableReason = !order
    ? "Ninguna prenda de tu carrito se puede pedir por ahora."
    : catalog.settings.whatsapp.status !== "confirmed"
      ? "WhatsApp se activa cuando ALVENTO confirme su número oficial. Mientras, copia tu ticket."
      : "No pudimos preparar el enlace de WhatsApp. Copia tu ticket y envíaselo a ALVENTO.";

  return (
    <Sheet open={open} onClose={close} labelledBy="cart-title" placement="side" testId="cart-panel">
      <div ref={rootRef} className={styles.root}>
        <header className={styles.head}>
          <div className={styles.headMain}>
            <span ref={bagRef} className={styles.headIcon} aria-hidden="true">
              <BagIcon size={22} />
            </span>
            <div className={styles.headText}>
              <h2 id="cart-title" className={styles.title}>
                Tu carrito
              </h2>
              <p className={styles.count} data-testid="cart-count">
                {!hydrated ? (
                  " "
                ) : units === 0 ? (
                  "Sin piezas"
                ) : (
                  <>
                    <RollNumber value={units} /> {pieces(units)}
                  </>
                )}
              </p>
            </div>
          </div>
          <button type="button" className={`icon-btn ${styles.close}`} aria-label="Cerrar carrito" onClick={close} data-autofocus>
            <CloseIcon />
          </button>
        </header>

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
                  <InfoIcon size={18} />
                  <span>{n.message}</span>
                  <button type="button" className={styles.noticeClose} onClick={() => dismissNotice(n.id)} aria-label="Descartar aviso">
                    <CloseIcon size={16} />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {hydrated && !hasLines ? <CartEmpty onNavigate={navigateAway} /> : null}

          {hasLines ? (
            <>
              <ul ref={listRef} className={styles.lines} aria-label="Prendas en tu carrito">
                {cart.lines.map((item) => (
                  <CartLineItem
                    key={item.variant.id}
                    item={item}
                    onQuantity={(qty) => setQuantity(item.variant.id, qty)}
                    onRemove={() => remove(item.variant.id)}
                    onNavigate={navigateAway}
                  />
                ))}
              </ul>

              {blockedCount > 0 ? (
                <p className={styles.blocked}>
                  <InfoIcon size={16} />
                  {blockedCount === 1
                    ? "Una prenda no se puede pedir y no va en tu ticket."
                    : `${blockedCount} prendas no se pueden pedir y no van en tu ticket.`}
                </p>
              ) : null}

              <div className={styles.options} data-cart-enter>
                <PromoField key={session} onNavigate={navigateAway} />
                <InvoiceSwitch />
              </div>

              <dl className={styles.breakdown} data-cart-enter>
                <div className={styles.row}>
                  <dt>Subtotal</dt>
                  <dd>
                    <RollNumber value={subtotalLabel} compare={cart.subtotalCents} testId="cart-subtotal" />
                  </dd>
                </div>
                {discount ? (
                  <div className={`${styles.row} ${styles.discount}`} data-testid="cart-discount">
                    <dt>
                      <TagIcon size={16} />
                      Descuento <span className={styles.code}>{discount.code}</span>
                    </dt>
                    <dd>
                      −<RollNumber value={formatMXN(discount.amountCents)} compare={discount.amountCents} />
                    </dd>
                  </div>
                ) : null}
                {quoteUnits > 0 ? (
                  <div className={styles.row} data-testid="cart-quote-units">
                    <dt>
                      <ChatIcon size={16} />
                      Por cotizar
                    </dt>
                    <dd>
                      {quoteUnits} {pieces(quoteUnits)}
                    </dd>
                  </div>
                ) : null}
                <div className={styles.row}>
                  <dt>
                    <TruckIcon size={16} />
                    Envío
                  </dt>
                  <dd className={styles.soft}>Por calcular</dd>
                </div>
              </dl>

              <p className={styles.note} data-cart-enter>
                <InfoIcon size={16} />
                <span>Es una solicitud: ALVENTO confirma existencias, envío y pago por WhatsApp.</span>
              </p>

              <div ref={ticketSlotRef} id="cart-ticket" className={styles.ticketSlot}>
                {ticketShown ? <TicketPreview message={message} autoSelect={copyState === "error"} /> : null}
              </div>
            </>
          ) : null}
        </div>

        {undoVisible && lastRemoved ? (
          <div className={styles.undoDock}>
            <div className={styles.undo} data-testid="cart-undo">
              <TrashIcon size={16} />
              <p className={styles.undoText}>
                Quitaste <strong>{lastRemoved.label}</strong>.
              </p>
              <button ref={undoButtonRef} type="button" className={styles.undoButton} onClick={undo}>
                Deshacer
              </button>
              {/* Nombre sin la palabra "Deshacer": las pruebas buscan ese botón por nombre. */}
              <button type="button" className={styles.undoClose} onClick={hideUndo} aria-label="Ocultar este aviso">
                <CloseIcon size={16} />
              </button>
            </div>
          </div>
        ) : null}

        {hasLines ? (
          <footer className={styles.foot}>
            <div className={styles.total} data-cart-enter>
              <div className={styles.totalText}>
                <p className={styles.totalLabel}>Total estimado</p>
                <p className={styles.totalHint}>
                  {quoteUnits > 0 ? `${quoteUnits} ${pieces(quoteUnits)} por cotizar · envío aparte` : "+ envío, por calcular"}
                </p>
              </div>
              {estimated !== null ? (
                <p className={styles.totalValue}>
                  <RollNumber value={formatMXN(estimated)} compare={estimated} testId="cart-total" />
                </p>
              ) : (
                <p className={styles.totalPending} data-testid="cart-total">
                  {order ? "Se confirma por WhatsApp" : "—"}
                </p>
              )}
            </div>

            <div className={styles.ctaWrap} data-cart-enter>
              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`btn btn--lg btn--block ${styles.cta}`}
                  onClick={onSend}
                  // Botón a todo lo ancho: fuerza baja para que no se salga del borde del panel.
                  data-magnetic="0.1"
                  data-testid="whatsapp-checkout"
                >
                  <span className={styles.ctaIcon} data-send-icon>
                    <WhatsAppIcon />
                  </span>
                  <RollLabel>Enviar pedido por WhatsApp</RollLabel>
                  <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  <span className={styles.ctaArrow} data-send-arrow>
                    <ArrowUpRightIcon className="btn__arrow btn__arrow--up" />
                  </span>
                </a>
              ) : (
                <button
                  type="button"
                  className={`btn btn--lg btn--block ${styles.cta}`}
                  disabled
                  aria-describedby="cart-whatsapp-why"
                  data-testid="whatsapp-checkout"
                >
                  <WhatsAppIcon />
                  Enviar pedido por WhatsApp
                </button>
              )}
              {!whatsappUrl ? (
                <p id="cart-whatsapp-why" className={styles.why}>
                  <InfoIcon size={16} />
                  <span>{unavailableReason}</span>
                </p>
              ) : null}
              {/* Se anuncia en la región de estado del pie (siempre presente): aquí solo se ve. */}
              {sent ? (
                <p className={styles.sent} aria-hidden="true" data-testid="whatsapp-sent">
                  <CheckIcon size={16} />
                  <span>{SENT_MESSAGE}</span>
                </p>
              ) : null}
            </div>

            <div className={styles.links} data-cart-enter>
              <button
                type="button"
                className={styles.link}
                aria-expanded={ticketShown}
                aria-controls="cart-ticket"
                onClick={toggleTicket}
                disabled={!order}
                data-testid="ticket-toggle"
              >
                <ReceiptIcon size={16} />
                <span className={styles.linkText}>Ver ticket</span>
                <ChevronDownIcon size={16} className={styles.chev} />
              </button>
              <span className={styles.dot} aria-hidden="true" />
              <button
                type="button"
                className={styles.link}
                onClick={copyTicket}
                disabled={!order || copyState === "copying"}
                data-state={copyState}
                data-testid="copy-ticket"
              >
                {copyState === "copied" ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
                <span className={styles.linkText}>{copyLabel}</span>
              </button>
            </div>
            {copyState === "error" ? (
              <p className={styles.copyError} role="alert">
                Selecciona el texto del ticket y cópialo.
              </p>
            ) : null}
            <p className="sr-only" role="status">
              {copyState === "copied" ? "Ticket copiado al portapapeles." : sent ? SENT_MESSAGE : ""}
            </p>
          </footer>
        ) : null}
      </div>
    </Sheet>
  );
}
