"use client";

import Link from "next/link";
import { useId } from "react";
import { Luz, luzDe } from "@/components/garment/Escenario";
import { Recorte } from "@/components/garment/Recorte";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { ChevronDownIcon, InfoIcon, MinusIcon, PlusIcon } from "@/components/ui/icons";
import type { ResolvedLine } from "@/lib/cart/cart";
import { blockReasonLabel, checkPurchasable, dropOf, variantsOfColor } from "@/lib/catalog/queries";
import { formatMXN } from "@/lib/money";
import { productHref } from "@/lib/routes";
import { RollNumber } from "./RollNumber";
import styles from "./CartLineItem.module.css";

interface Props {
  item: ResolvedLine;
  /** Identifica el renglón para las animaciones del panel (no cambia al cambiar de talla). */
  lineKey: string;
  onQuantity: (qty: number) => void;
  /** Quita la línea (el panel la colapsa con animación y ofrece Deshacer). */
  onRemove: () => void;
  onNavigate?: () => void;
}

/**
 * Una prenda del carrito: se ve completa, y la talla y la cantidad se cambian ahí mismo.
 * La talla es un <select> nativo: en el celular abre la rueda de siempre. Lo apartado se ve
 * igual, pero sin precio.
 */
export function CartLineItem({ item, lineKey, onQuantity, onRemove, onNavigate }: Props) {
  const { catalog, allowReference, swapVariant } = useStore();
  const sizeId = useId();
  const { product, variant, color, line, state } = item;
  const label = `${product.name}, ${color.name}, talla ${variant.size}`;
  const href = productHref(product.slug, color.id);
  const blocked = state !== "ok";
  const atMax = !blocked && line.quantity >= item.maxQuantity;
  const sizes = variantsOfColor(product, color.id);

  return (
    <li
      className={styles.line}
      data-line={lineKey}
      data-state={state}
      data-reserve={item.reserve ? "" : undefined}
      data-cart-enter
      data-testid={item.reserve ? "cart-reserve" : "cart-line"}
    >
      <div className={styles.inner} data-line-inner>
        <Link href={href} className={styles.thumb} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
          {color.cutout ? (
            <>
              <Luz tono={luzDe(dropOf(catalog, product))} />
              <Recorte id={color.images[0] === color.cutout.back ? color.cutout.back : color.cutout.front} sizes="140px" priority className={styles.cutout} />
            </>
          ) : (
            <Photo id={color.images[0] ?? ""} sizes="140px" alt="" className={styles.photo} />
          )}
        </Link>

        <div className={styles.body}>
          <div className={styles.top}>
            <Link href={href} className={styles.name} onClick={onNavigate}>
              {product.name}
            </Link>
            {item.reserve ? null : (
              <p className={styles.price}>
                {blocked ? (
                  "No disponible"
                ) : item.lineTotalCents !== null ? (
                  <RollNumber value={formatMXN(item.lineTotalCents)} compare={item.lineTotalCents} />
                ) : (
                  "Por cotizar"
                )}
              </p>
            )}
          </div>

          <div className={styles.meta}>
            <span>{color.name}</span>
            <span className={styles.size}>
              <label htmlFor={sizeId}>Talla</label>
              <select id={sizeId} value={variant.id} onChange={(e) => swapVariant(variant.id, e.target.value)} data-testid="line-size">
                {sizes.map((v) => {
                  const ok = checkPurchasable(catalog, product, v, allowReference).ok;
                  return (
                    <option key={v.id} value={v.id} disabled={!ok && v.id !== variant.id}>
                      {v.size}
                      {ok ? "" : " (agotada)"}
                    </option>
                  );
                })}
              </select>
              <ChevronDownIcon size={15} />
            </span>
          </div>

          {blocked ? (
            <p className={styles.warn} role="note">
              <InfoIcon size={17} />
              <span>{blockReasonLabel[state]} No va en tu pedido.</span>
            </p>
          ) : null}

          <div className={styles.actions}>
            <div className={styles.stepper} role="group" aria-label={`Cantidad de ${label}`}>
              <button
                type="button"
                className={styles.step}
                aria-label={`Quitar una pieza de ${label}`}
                onClick={() => (line.quantity <= 1 ? onRemove() : onQuantity(line.quantity - 1))}
                data-testid="line-dec"
              >
                <MinusIcon size={18} />
              </button>
              <span className={styles.qty}>
                <RollNumber value={line.quantity} testId="line-qty" />
                <span className="sr-only"> {line.quantity === 1 ? "pieza" : "piezas"}</span>
              </span>
              <button
                type="button"
                className={styles.step}
                aria-label={`Agregar una pieza de ${label}`}
                onClick={() => onQuantity(line.quantity + 1)}
                disabled={blocked || atMax}
                data-testid="line-inc"
              >
                <PlusIcon size={18} />
              </button>
            </div>
            <button type="button" className={styles.remove} onClick={onRemove} aria-label={`Quitar ${label}`} data-testid="line-remove">
              Quitar
            </button>
          </div>

          {atMax ? (
            <p className={styles.hint}>
              {/* El tope puede ser el de existencias o el de la tienda por línea: solo se
                  habla de lo que queda cuando de verdad es eso. */}
              {item.reserve || variant.stock === null || variant.stock > item.maxQuantity
                ? "¿Quieres más? Pídelas por WhatsApp."
                : variant.stock === 1
                  ? "Es la última que queda."
                  : `Solo quedan ${item.maxQuantity}.`}
            </p>
          ) : null}
        </div>
      </div>
    </li>
  );
}
