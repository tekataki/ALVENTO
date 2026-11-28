"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { Photo } from "@/components/Photo";
import { MinusIcon, PlusIcon } from "@/components/ui/icons";
import type { ResolvedLine } from "@/lib/cart/cart";
import { blockReasonLabel } from "@/lib/catalog/queries";
import { formatMXN } from "@/lib/money";
import { productHref } from "@/lib/routes";
import styles from "./CartPanel.module.css";

interface Props {
  item: ResolvedLine;
  onQuantity: (qty: number) => void;
  onRemove: () => void;
  onNavigate?: () => void;
}

export const CartLineItem = forwardRef<HTMLLIElement, Props>(function CartLineItem({ item, onQuantity, onRemove, onNavigate }, ref) {
  const { product, variant, color, line, state } = item;
  const label = `${product.name}, ${color.name}, talla ${variant.size}`;
  const blocked = state !== "ok";
  const atMax = !blocked && line.quantity >= item.maxQuantity;

  return (
    <li ref={ref} className={styles.line} data-flip-id={variant.id} data-state={state} data-testid="cart-line">
      <Link href={productHref(product.slug, color.id)} className={styles.thumb} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
        <Photo id={color.images[0] ?? ""} sizes="96px" alt="" />
      </Link>
      <div className={styles.lineBody}>
        <div className={styles.lineTop}>
          <Link href={productHref(product.slug, color.id)} className={styles.lineName} onClick={onNavigate}>
            {product.name}
          </Link>
          <span className={styles.lineTotal}>{item.lineTotalCents !== null ? formatMXN(item.lineTotalCents) : "—"}</span>
        </div>
        <p className={styles.lineMeta}>
          {color.name} · Talla {variant.size}
          {item.unitPriceCents !== null && line.quantity > 1 ? ` · ${formatMXN(item.unitPriceCents)} c/u` : ""}
        </p>
        {blocked ? (
          <p className={styles.lineWarn} role="note">
            {blockReasonLabel[state]} No cuenta en el subtotal.
          </p>
        ) : null}
        <div className={styles.lineActions}>
          <div className={styles.stepper} role="group" aria-label={`Cantidad de ${label}`}>
            <button
              type="button"
              aria-label={line.quantity <= 1 ? `Quitar ${label}` : `Quitar una pieza de ${label}`}
              onClick={() => (line.quantity <= 1 ? onRemove() : onQuantity(line.quantity - 1))}
            >
              <MinusIcon />
            </button>
            <output aria-live="off" aria-label={`${line.quantity} en el carrito`} data-testid="line-qty">
              {line.quantity}
            </output>
            <button
              type="button"
              aria-label={`Agregar una pieza de ${label}`}
              onClick={() => onQuantity(line.quantity + 1)}
              disabled={blocked || atMax}
              title={atMax ? "No hay más piezas disponibles" : undefined}
            >
              <PlusIcon />
            </button>
          </div>
          <button type="button" className={styles.remove} onClick={onRemove} aria-label={`Eliminar ${label} del carrito`}>
            Eliminar
          </button>
        </div>
        {atMax && variant.stock !== null ? (
          <p className={styles.lineHint}>
            {variant.stock === 1 ? "Solo queda 1 pieza." : `Máximo ${item.maxQuantity} piezas disponibles.`}
          </p>
        ) : null}
      </div>
    </li>
  );
});
