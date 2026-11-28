"use client";

import { useId, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, MinusIcon, PlusIcon, RulerIcon } from "@/components/ui/icons";
import {
  availabilityLabel,
  availabilityOf,
  blockReasonLabel,
  checkPurchasable,
  colorOf,
  dropOf,
  variantsOfColor,
} from "@/lib/catalog/queries";
import type { Product, SizeCode } from "@/lib/catalog/types";
import { Price } from "./Price";
import styles from "./VariantPicker.module.css";

interface Props {
  product: Product;
  colorId: string;
  onColorChange: (colorId: string) => void;
  /** Contexto compacto (vista rápida). */
  compact?: boolean;
  headingLevel?: "h1" | "h2";
  titleId?: string;
}

export function VariantPicker({ product, colorId, onColorChange, compact = false, headingLevel = "h1", titleId }: Props) {
  const { catalog, allowReference, addToCart, lines, openSizeGuide, openPanel } = useStore();
  const uid = useId();
  const color = colorOf(product, colorId);
  const variants = useMemo(() => variantsOfColor(product, color.id), [product, color.id]);
  const [size, setSize] = useState<SizeCode | null>(null);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);
  const drop = dropOf(catalog, product);

  const selected = variants.find((v) => v.size === size) ?? null;
  const check = selected ? checkPurchasable(catalog, product, selected, allowReference) : null;
  const inCart = selected ? (lines.find((l) => l.variantId === selected.id)?.quantity ?? 0) : 0;
  const maxQty = check?.ok ? Math.max(0, Math.min(check.maxQuantity, 10) - inCart) : 1;

  const qtyValue = Math.min(qty, Math.max(1, maxQty));

  // Al cambiar de color se conserva la talla solo si sigue siendo válida en el nuevo color.
  const changeColor = (nextId: string) => {
    const next = colorOf(product, nextId);
    if (size) {
      const v = variantsOfColor(product, next.id).find((x) => x.size === size);
      const state = v ? availabilityOf(v) : "unavailable";
      if (!v || state === "sold_out" || state === "unavailable") {
        setSize(null);
        setMessage(`La talla ${size} no está disponible en ${next.name}. Elige otra.`);
      } else {
        setMessage(null);
      }
    } else {
      setMessage(null);
    }
    setQty(1);
    onColorChange(next.id);
  };

  // Motivo general cuando la prenda no se puede pedir aún (antes de elegir talla).
  const productBlock = (() => {
    if (!variants.length) return "unavailable" as const;
    const sample = variants[0]!;
    const c = checkPurchasable(catalog, product, sample, allowReference);
    if (!c.ok && (c.reason === "price_pending" || c.reason === "drop_not_live" || c.reason === "not_published")) return c.reason;
    return null;
  })();

  const handleAdd = () => {
    setMessage(null);
    if (!selected) {
      setMessage("Elige una talla para continuar.");
      sizeGroupRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return;
    }
    const result = addToCart(selected.id, qtyValue);
    if (result.ok) {
      setAdded(true);
      setQty(1);
      window.setTimeout(() => setAdded(false), 1800);
      if (result.capped) setMessage("Añadimos las piezas disponibles de esta talla.");
    } else if (result.reason === "limit") {
      setMessage("Ya tienes en el carrito todas las piezas disponibles de esta talla.");
    } else {
      setMessage(blockReasonLabel[result.reason]);
    }
  };

  const Heading = headingLevel;
  const blockedLabel =
    productBlock === "price_pending"
      ? "Precio por confirmar"
      : productBlock === "drop_not_live"
        ? "Disponible al abrir el drop"
        : productBlock === "not_published"
          ? "Próximamente"
          : null;

  return (
    <div className={styles.picker} data-compact={compact ? "" : undefined}>
      <div className={styles.head}>
        {drop ? <p className={`label ${styles.drop}`}>{drop.code}</p> : null}
        <Heading id={titleId} className={styles.name}>
          {product.name}
        </Heading>
        <p className={styles.price} data-testid="product-price">
          <Price product={product} variant={selected} allowReference={allowReference} />
        </p>
        {!compact ? <p className={`${styles.summary} muted`}>{product.summary}</p> : null}
      </div>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          Color <span className={styles.legendValue}>{color.name}</span>
        </legend>
        <div className={styles.colors}>
          {product.colors.map((c) => (
            <label key={c.id} className={styles.colorOption} title={c.name}>
              <input
                type="radio"
                name={`${uid}-color`}
                value={c.id}
                checked={c.id === color.id}
                onChange={() => changeColor(c.id)}
              />
              <span className={styles.swatch} style={{ background: c.swatch }} aria-hidden="true" />
              <span className={styles.colorName}>{c.name}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={styles.group} ref={sizeGroupRef} aria-describedby={`${uid}-size-help`}>
        <legend className={styles.legend}>
          Talla {selected ? <span className={styles.legendValue}>{selected.size}</span> : null}
        </legend>
        <div className={styles.sizes}>
          {variants.map((v) => {
            const availability = availabilityOf(v);
            const disabled = availability === "sold_out" || availability === "unavailable";
            return (
              <label key={v.id} className={styles.sizeOption} data-disabled={disabled ? "" : undefined}>
                <input
                  type="radio"
                  name={`${uid}-size`}
                  value={v.size}
                  checked={size === v.size}
                  disabled={disabled}
                  onChange={() => {
                    setMessage(null);
                    setSize(v.size);
                    setQty(1);
                  }}
                  aria-label={disabled ? `${v.size}, ${availabilityLabel[availability].toLowerCase()}` : v.size}
                  data-testid={`size-${v.size}`}
                />
                <span className={styles.sizeCode}>{v.size}</span>
                {disabled ? <span className={styles.sizeNote}>{availabilityLabel[availability]}</span> : null}
              </label>
            );
          })}
        </div>
        <div id={`${uid}-size-help`} className={styles.sizeHelp}>
          {selected ? (
            <span className="status" data-state={availabilityOf(selected)}>
              {availabilityLabel[availabilityOf(selected)]}
              {selected.stock !== null && selected.stock > 0 && selected.stock <= 2
                ? ` · ${selected.stock === 1 ? "queda 1 pieza" : `quedan ${selected.stock}`}`
                : ""}
            </span>
          ) : variants.some((v) => availabilityOf(v) === "sold_out") ? (
            <span className="muted">Las tallas agotadas no se pueden elegir.</span>
          ) : (
            <span className="muted">Elige tu talla.</span>
          )}
          {product.sizeGuide ? (
            <button type="button" className={styles.guideBtn} onClick={(e) => openSizeGuide(product.id, e.currentTarget)}>
              <RulerIcon /> Guía de tallas
            </button>
          ) : null}
        </div>
      </fieldset>

      {!blockedLabel ? (
        <div className={styles.buyRow}>
          <div className={styles.qty} role="group" aria-label="Cantidad">
            <button type="button" aria-label="Una pieza menos" onClick={() => setQty(Math.max(1, qtyValue - 1))} disabled={qtyValue <= 1}>
              <MinusIcon />
            </button>
            <output aria-live="polite" aria-label={`Cantidad: ${qtyValue}`} data-testid="picker-qty">
              {qtyValue}
            </output>
            <button
              type="button"
              aria-label="Una pieza más"
              onClick={() => setQty(Math.min(Math.max(1, maxQty), qtyValue + 1))}
              disabled={!selected || qtyValue >= maxQty}
            >
              <PlusIcon />
            </button>
          </div>
          <button
            type="button"
            className={`btn btn--lg ${styles.addBtn}`}
            onClick={handleAdd}
            data-added={added ? "" : undefined}
            data-testid="add-to-cart"
            disabled={Boolean(selected && check && !check.ok) || (selected !== null && maxQty <= 0)}
          >
            {added ? (
              <>
                <CheckIcon /> Añadido
              </>
            ) : selected && maxQty <= 0 ? (
              "Ya está en tu carrito"
            ) : (
              "Añadir al carrito"
            )}
          </button>
        </div>
      ) : (
        <div className={styles.blocked}>
          <button type="button" className="btn btn--lg btn--block" disabled aria-describedby={`${uid}-blocked`}>
            {blockedLabel}
          </button>
          <p id={`${uid}-blocked`} className="muted">
            {blockReasonLabel[productBlock!]}
          </p>
        </div>
      )}

      <p className={styles.message} role="status" aria-live="polite">
        {message}
        {added ? (
          <>
            {" "}
            <button type="button" className="link" onClick={(e) => openPanel("cart", e.currentTarget)}>
              Ver carrito
            </button>
          </>
        ) : null}
      </p>
    </div>
  );
}
