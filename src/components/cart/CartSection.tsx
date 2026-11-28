"use client";

import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, BagIcon, ChatIcon, InfoIcon, SparkleIcon, TagIcon, WhatsAppIcon } from "@/components/ui/icons";
import { findPromo, SIGNUP_PROMO } from "@/lib/checkout/promo";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import { formatMXN } from "@/lib/money";
import { CATALOG_HREF } from "@/lib/routes";
import { RollNumber } from "./RollNumber";
import { useCheckout } from "./useCheckout";
import styles from "./CartSection.module.css";

const STACK = 4;
const pieces = (n: number) => (n === 1 ? "pieza" : "piezas");

/**
 * Sección «Carrito» antes del pie (enlazable con #carrito). Comparte estado con el
 * panel: resumen de piezas, miniaturas apiladas, total estimado, salida por WhatsApp
 * (el mismo ticket que el panel) y "Editar carrito", que abre el panel.
 * Vacía: banda con invitación al registro (15 %).
 */
export function CartSection() {
  const { cart, hydrated, openPanel, promoCode } = useStore();
  const { order, whatsappUrl } = useCheckout();
  const rootRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const filled = hydrated && cart.lines.length > 0;
  const thumbs = cart.lines.slice(0, STACK);
  const extra = cart.lines.length - thumbs.length;
  const blocked = cart.units - cart.readyUnits;
  const quoteUnits = order?.quoteUnits ?? 0;
  const estimated = order?.estimatedTotalCents ?? null;
  const promo = findPromo(promoCode);

  // Entrada al verla por primera vez. La sección vive en el layout (no se vuelve a montar
  // al navegar), por eso usa IntersectionObserver y no un ScrollTrigger que habría que
  // recalcular. Solo se anima si al montar está fuera de pantalla: el contenedor se
  // oculta con JS (sin JS se ve completa) y aparece al entrar, sin parpadear lo que ya
  // estaba a la vista.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        const stage = stageRef.current;
        if (!root || !stage || typeof IntersectionObserver === "undefined") return;
        if (root.getBoundingClientRect().top < window.innerHeight * 0.9) return;
        gsap.set(stage, { opacity: 0 });
        const io = new IntersectionObserver(
          (entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            io.disconnect();
            gsap.set(stage, { opacity: 1 });
            const blocks = root.querySelectorAll("[data-reveal]");
            if (blocks.length) {
              gsap.fromTo(
                blocks,
                { y: 26, opacity: 0 },
                { y: 0, opacity: 1, duration: 0.75, ease: "alvento", stagger: 0.08, clearProps: "transform,opacity" },
              );
            }
            const stack = root.querySelectorAll("[data-stack-item]");
            if (stack.length) {
              gsap.fromTo(
                stack,
                { x: -22, rotate: -10, opacity: 0 },
                { x: 0, rotate: 0, opacity: 1, duration: 0.8, delay: 0.2, ease: "back.out(1.7)", stagger: 0.07, clearProps: "transform,opacity" },
              );
            }
          },
          // Cuando su borde superior pasa el 90 % del alto de la ventana (sirve con cualquier alto).
          { rootMargin: "0px 0px -10% 0px" },
        );
        io.observe(root);
        return () => io.disconnect();
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id="carrito"
      className={styles.section}
      aria-labelledby={filled ? "carrito-kicker carrito-title" : "carrito-title"}
      data-testid="cart-section"
    >
      <div ref={stageRef} className="container">
        {filled ? (
          <div className={styles.card}>
            <div className={styles.info} data-reveal>
              <span id="carrito-kicker" className="eyebrow">
                Tu carrito
              </span>
              <h2 id="carrito-title" className={styles.title}>
                Listo para salir.
              </h2>
              <p className={styles.summary}>
                <RollNumber value={`${cart.units} ${pieces(cart.units)}`} compare={cart.units} testId="cart-section-units" />
                <span className={styles.sep} aria-hidden="true" />
                <span>
                  Subtotal{" "}
                  <strong>
                    <RollNumber
                      value={cart.subtotalCents === 0 && quoteUnits > 0 ? "—" : formatMXN(cart.subtotalCents)}
                      compare={cart.subtotalCents}
                      testId="cart-section-subtotal"
                    />
                  </strong>
                </span>
              </p>
              {(promo && order?.discount) || quoteUnits > 0 || blocked > 0 ? (
                <ul className={styles.notes}>
                  {promo && order?.discount ? (
                    <li>
                      <TagIcon size={16} />
                      {promo.code} aplicado: −{formatMXN(order.discount.amountCents)}
                    </li>
                  ) : null}
                  {quoteUnits > 0 ? (
                    <li>
                      <ChatIcon size={16} />
                      {quoteUnits} {pieces(quoteUnits)} por cotizar por WhatsApp
                    </li>
                  ) : null}
                  {blocked > 0 ? (
                    <li>
                      <InfoIcon size={16} />
                      {blocked} {pieces(blocked)} sin poder pedir
                    </li>
                  ) : null}
                </ul>
              ) : null}
            </div>

            <ul className={styles.stack} aria-label="Prendas en tu carrito" data-reveal>
              {thumbs.map((item, i) => (
                <li key={item.variant.id} className={styles.stackItem} style={{ "--i": i } as CSSProperties}>
                  <span className={styles.stackCard} data-stack-item>
                    <Photo id={item.color.images[0] ?? ""} sizes="96px" alt={`${item.product.name}, ${item.color.name}, talla ${item.variant.size}`} />
                    {item.line.quantity > 1 ? <span className={styles.qty}>×{item.line.quantity}</span> : null}
                  </span>
                </li>
              ))}
              {extra > 0 ? (
                <li className={styles.stackItem} style={{ "--i": thumbs.length } as CSSProperties}>
                  <span className={`${styles.stackCard} ${styles.more}`} data-stack-item>
                    <span aria-hidden="true">+{extra}</span>
                    <span className="sr-only">y {extra === 1 ? "una prenda más" : `${extra} prendas más`}</span>
                  </span>
                </li>
              ) : null}
            </ul>

            <div className={styles.side} data-reveal>
              <div className={styles.total}>
                <span className={styles.totalLabel}>Total estimado</span>
                {estimated !== null ? (
                  <span className={styles.totalValue}>
                    <RollNumber value={formatMXN(estimated)} compare={estimated} testId="cart-section-total" />
                  </span>
                ) : (
                  <span className={styles.totalPending} data-testid="cart-section-total">
                    {order ? "Se confirma por WhatsApp" : "—"}
                  </span>
                )}
                <span className={styles.totalHint}>Envío por calcular. ALVENTO confirma existencias y pago.</span>
              </div>
              <div className={styles.actions}>
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`btn btn--lg ${styles.cta}`}
                    data-magnetic="0.2"
                    data-testid="cart-section-whatsapp"
                  >
                    <WhatsAppIcon />
                    <RollLabel>Enviar pedido por WhatsApp</RollLabel>
                    <span className="sr-only"> (se abre en una pestaña nueva)</span>
                  </a>
                ) : null}
                <button
                  type="button"
                  className={`btn btn--lg ${whatsappUrl ? "btn--ghost" : ""} ${styles.edit}`}
                  onClick={(event) => openPanel("cart", event.currentTarget)}
                  data-testid="cart-section-edit"
                >
                  <BagIcon size={19} />
                  <RollLabel>Editar carrito</RollLabel>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.band} data-reveal>
            <span className={styles.bandIcon} aria-hidden="true">
              <BagIcon size={26} />
            </span>
            <div className={styles.bandText}>
              <h2 id="carrito-title" className={styles.bandTitle}>
                {hydrated ? "Tu carrito está vacío." : "Tu carrito"}
              </h2>
              <p className={styles.bandBody}>
                {!hydrated
                  ? "Cargando tu carrito…"
                  : promo
                    ? `Tu cupón ${promo.code} ya está listo para tu primer pedido.`
                    : `Regístrate y obtén ${SIGNUP_PROMO.percent} % en tu primera compra.`}
              </p>
            </div>
            <div className={styles.bandActions}>
              <Link href={CATALOG_HREF} className="btn btn--lg" data-magnetic="0.2">
                <RollLabel>Ver colección</RollLabel>
                <ArrowIcon className="btn__arrow" />
              </Link>
              {hydrated && !promo ? (
                <Link href="/#registro" className="btn btn--ghost btn--lg" data-testid="cart-section-signup">
                  <SparkleIcon />
                  <RollLabel>Registrarme</RollLabel>
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
