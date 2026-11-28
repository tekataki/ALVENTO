"use client";

import Link from "next/link";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { formatMXN } from "@/lib/money";
import { CATALOG_HREF } from "@/lib/routes";
import styles from "./CartSection.module.css";

/**
 * Sección «Carrito» antes del footer (enlazable con #carrito). Comparte el mismo
 * estado que el panel del header: editar aquí abre ese mismo panel.
 */
export function CartSection() {
  const { cart, hydrated, openPanel } = useStore();
  const empty = hydrated && cart.lines.length === 0;
  const thumbs = cart.lines.slice(0, 4);

  return (
    <section id="carrito" className={styles.section} aria-labelledby="carrito-title" data-testid="cart-section">
      <div className={`container ${styles.inner}`}>
        <div className={styles.text}>
          <h2 id="carrito-title" className={styles.title}>
            Carrito
          </h2>
          {!hydrated ? (
            <p className="muted">Cargando tu carrito…</p>
          ) : empty ? (
            <p className="muted">Tu carrito está vacío.</p>
          ) : (
            <p className={styles.summary}>
              <span data-testid="cart-section-units">
                {cart.units} {cart.units === 1 ? "pieza" : "piezas"}
              </span>
              <span aria-hidden="true"> · </span>
              <span>
                Subtotal <strong data-testid="cart-section-subtotal">{formatMXN(cart.subtotalCents)}</strong>
              </span>
              {cart.readyUnits < cart.units ? <span className="muted"> · {cart.units - cart.readyUnits} sin poder pedir</span> : null}
            </p>
          )}
          <p className={`${styles.note} muted`}>Envío pendiente de calcular. La tienda confirma existencias y pago antes de cobrar.</p>
        </div>

        <div className={styles.side}>
          {thumbs.length ? (
            <ul className={styles.thumbs} aria-label="Prendas en tu carrito">
              {thumbs.map((item) => (
                <li key={item.variant.id} className={styles.thumb}>
                  <Photo id={item.color.images[0] ?? ""} sizes="80px" alt={`${item.product.name}, ${item.color.name}, talla ${item.variant.size}`} />
                  {item.line.quantity > 1 ? <span className={styles.qty}>×{item.line.quantity}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          <div className={styles.actions}>
            {empty ? (
              <Link href={CATALOG_HREF} className="btn btn--lg">
                Ver colección <ArrowIcon />
              </Link>
            ) : (
              <button type="button" className="btn btn--lg" onClick={(e) => openPanel("cart", e.currentTarget)} disabled={!hydrated} data-testid="cart-section-edit">
                Editar carrito
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
