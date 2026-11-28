"use client";

import Link from "next/link";
import { Photo } from "@/components/Photo";
import { InfoIcon, MinusIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import type { ResolvedLine } from "@/lib/cart/cart";
import { blockReasonLabel } from "@/lib/catalog/queries";
import { formatMXN } from "@/lib/money";
import { productHref } from "@/lib/routes";
import { RollNumber } from "./RollNumber";
import styles from "./CartLineItem.module.css";

interface Props {
  item: ResolvedLine;
  onQuantity: (qty: number) => void;
  /** Quita la línea (el panel la colapsa con animación y ofrece Deshacer). */
  onRemove: () => void;
  onNavigate?: () => void;
}

/**
 * Una prenda del carrito: miniatura redondeada, nombre, color · talla, SKU, precio
 * (o "Por cotizar"), selector de cantidad con iconos y eliminar.
 * `data-line` identifica la variante para las animaciones del panel.
 */
export function CartLineItem({ item, onQuantity, onRemove, onNavigate }: Props) {
  const { product, variant, color, line, state } = item;
  const label = `${product.name}, ${color.name}, talla ${variant.size}`;
  const href = productHref(product.slug, color.id);
  const blocked = state !== "ok";
  const atMax = !blocked && line.quantity >= item.maxQuantity;
  const pieces = line.quantity === 1 ? "pieza" : "piezas";

  return (
    <li className={styles.line} data-line={variant.id} data-state={state} data-cart-enter data-testid="cart-line">
      <div className={styles.inner} data-line-inner>
        <Link href={href} className={styles.thumb} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
          <Photo id={color.images[0] ?? ""} sizes="96px" alt="" />
        </Link>

        <div className={styles.body}>
          <div className={styles.top}>
            <Link href={href} className={styles.name} onClick={onNavigate}>
              {product.name}
            </Link>
            <div className={styles.price}>
              {blocked ? (
                <span className={styles.none}>No disponible</span>
              ) : item.lineTotalCents !== null ? (
                <span className={styles.amount}>
                  <RollNumber value={formatMXN(item.lineTotalCents)} compare={item.lineTotalCents} />
                </span>
              ) : (
                <span className={styles.quote} title="ALVENTO te confirma el precio por WhatsApp">
                  Por cotizar
                </span>
              )}
              {!blocked && item.unitPriceCents !== null && line.quantity > 1 ? (
                <span className={styles.unit}>{formatMXN(item.unitPriceCents)} c/u</span>
              ) : null}
            </div>
          </div>

          <p className={styles.meta}>
            {color.name} · Talla {variant.size}
          </p>
          {variant.sku ? (
            <p className={styles.sku}>
              <span className={styles.skuLabel}>SKU</span> {variant.sku}
            </p>
          ) : null}

          {blocked ? (
            <p className={styles.warn} role="note">
              <InfoIcon size={16} />
              <span>{blockReasonLabel[state]} No va en tu ticket.</span>
            </p>
          ) : null}

          <div className={styles.actions}>
            <div className={styles.stepper} role="group" aria-label={`Cantidad de ${label}`}>
              <button
                type="button"
                className={styles.step}
                aria-label={`Quitar una pieza de ${label}`}
                title={line.quantity <= 1 ? "Quitar del carrito" : undefined}
                onClick={() => (line.quantity <= 1 ? onRemove() : onQuantity(line.quantity - 1))}
                data-testid="line-dec"
              >
                <MinusIcon size={16} />
              </button>
              <span className={styles.qty}>
                <RollNumber value={line.quantity} testId="line-qty" />
                <span className="sr-only"> {pieces}</span>
              </span>
              <button
                type="button"
                className={styles.step}
                aria-label={`Agregar una pieza de ${label}`}
                title={atMax ? "No hay más piezas disponibles" : undefined}
                onClick={() => onQuantity(line.quantity + 1)}
                disabled={blocked || atMax}
                data-testid="line-inc"
              >
                <PlusIcon size={16} />
              </button>
            </div>
            <button type="button" className={styles.trash} onClick={onRemove} aria-label={`Eliminar ${label} del carrito`} data-testid="line-remove">
              <TrashIcon size={19} />
            </button>
          </div>

          {atMax ? (
            <p className={styles.hint}>
              {/* El tope puede ser el de existencias o el de la tienda por línea: solo se
                  habla de "disponibles" cuando de verdad es lo que queda. */}
              {variant.stock === null || variant.stock > item.maxQuantity
                ? "¿Necesitas más piezas? Pregúntanos por WhatsApp."
                : variant.stock === 1
                  ? "Solo queda 1 pieza."
                  : `Máximo ${item.maxQuantity} piezas disponibles.`}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}
