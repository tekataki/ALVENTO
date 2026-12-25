"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { checkPurchasable, colorOf, dropOf, priceOf, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, SizeCode } from "@/lib/catalog/types";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { Price } from "./Price";
import styles from "./BuyBox.module.css";

interface Props {
  product: Product;
  colorId: string;
  onColorChange: (colorId: string) => void;
  /** La prenda sale volando desde la imagen del padre. */
  onAdded: () => void;
  headingLevel?: "h1" | "h2";
  titleId?: string;
}

/**
 * Lo necesario para pedir una prenda: qué es, cuánto cuesta, color, talla y un botón.
 * Si es de un drop que viene, el mismo camino la aparta: sin precio y sin pagar nada.
 */
export function BuyBox({ product, colorId, onColorChange, onAdded, headingLevel = "h1", titleId }: Props) {
  const { catalog, allowReference, addToCart, openPanel, openSizeGuide } = useStore();
  const uid = useId();
  const sizesRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<SizeCode | null>(null);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const checksOf = (id: string) => variantsOfColor(product, id).map((variant) => ({ variant, check: checkPurchasable(catalog, product, variant, allowReference) }));
  const color = colorOf(product, colorId);
  const sizes = checksOf(color.id);
  const selected = sizes.find((s) => s.variant.size === size)?.variant ?? null;
  const drop = dropOf(catalog, product);
  const reserve = sizes.some(({ check }) => check.ok && check.reserve);
  const closed = !sizes.length || sizes.every(({ check }) => !check.ok && (check.reason === "not_published" || check.reason === "drop_not_live"));
  const soldOut = !closed && sizes.every(({ check }) => !check.ok);
  const quote = !reserve && !closed && priceOf(product, selected, allowReference).cents === null;

  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = whatsappLink(phone, `Hola, ALVENTO 👋 Tengo una duda de ${product.name} (${color.name.toLowerCase()}${size ? `, talla ${size}` : ""}): `);

  // "Listo" dura lo que alguien tarda en verlo; luego se puede agregar otra.
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 6000);
    return () => window.clearTimeout(t);
  }, [done]);

  const pickColor = (next: string) => {
    if (size) {
      if (!checksOf(next).some((s) => s.variant.size === size && s.check.ok)) {
        setMessage(`En ${colorOf(product, next).name.toLowerCase()} no queda talla ${size}. Elige otra.`);
        setSize(null);
      } else {
        setMessage("");
      }
    }
    setDone(false);
    onColorChange(next);
  };

  const add = () => {
    if (!selected) {
      setMessage("Primero elige tu talla.");
      const group = sizesRef.current;
      group?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      if (group && !prefersReducedMotion()) {
        gsap.fromTo(group.querySelectorAll("[data-talla]"), { y: 0 }, { keyframes: { y: [0, -9, 0] }, duration: 0.42, stagger: 0.05, ease: "power2.out", clearProps: "transform" });
      }
      return;
    }
    const result = addToCart(selected.id, 1);
    if (result.ok) {
      setMessage("");
      setDone(true);
      onAdded();
    } else {
      setMessage(result.reason === "limit" ? `Ya tienes en tu carrito todo lo que hay en ${selected.size}.` : "Esta talla ya no se puede pedir.");
    }
  };

  const Heading = headingLevel;
  const stock = reserve ? null : (selected?.stock ?? null);

  return (
    <div className={styles.box}>
      <Heading id={titleId} className={styles.name}>
        {product.name}
      </Heading>
      <p className={styles.price} data-reserve={reserve ? "" : undefined} data-testid="product-price">
        {reserve ? `Próximamente, en el ${drop?.code ?? "siguiente drop"}` : closed ? "No disponible por ahora" : <Price product={product} variant={selected} allowReference={allowReference} />}
      </p>
      <p className={styles.summary}>
        {product.summary}
        {quote ? " El precio te lo damos por WhatsApp." : ""}
      </p>

      {product.colors.length > 1 ? (
        <fieldset className={styles.group}>
          <legend>Color</legend>
          <div className={styles.colors}>
            {product.colors.map((c) => (
              <label key={c.id} className={styles.color}>
                <input type="radio" name={`${uid}-color`} value={c.id} checked={c.id === color.id} onChange={() => pickColor(c.id)} />
                <span className={styles.swatch} style={{ background: c.swatch }} aria-hidden="true" />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
      ) : null}

      {closed ? null : (
        <div className={styles.group}>
          <div className={styles.sizeHead}>
            <p id={`${uid}-size`}>Talla</p>
            {product.sizeGuide ? (
              <button type="button" className={styles.guide} onClick={(e) => openSizeGuide(product.id, e.currentTarget)}>
                Guía de tallas
              </button>
            ) : null}
          </div>
          <div ref={sizesRef} className={styles.sizes} role="radiogroup" aria-labelledby={`${uid}-size`} aria-describedby={`${uid}-msg`}>
            {sizes.map(({ variant: v, check }) => (
              <label key={v.id} className={styles.size} data-off={check.ok ? undefined : ""} data-talla="">
                <input
                  type="radio"
                  name={`${uid}-size`}
                  value={v.size}
                  checked={size === v.size}
                  disabled={!check.ok}
                  onChange={() => {
                    setSize(v.size);
                    setMessage("");
                    setDone(false);
                  }}
                  aria-label={check.ok ? v.size : `${v.size}, agotada`}
                  data-testid={`size-${v.size}`}
                />
                <span>{v.size}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      <p id={`${uid}-msg`} className={styles.message} role="status">
        {message || (stock !== null && stock > 0 && stock <= 2 ? (stock === 1 ? "Queda 1 pieza." : `Quedan ${stock} piezas.`) : "")}
      </p>

      {closed ? null : done ? (
        <button type="button" className="btn btn--lg btn--block" onClick={(e) => openPanel("cart", e.currentTarget)} data-testid="view-cart">
          <CheckIcon size={20} /> {reserve ? "Apartada, ver mi carrito" : "Listo, ver mi carrito"}
          <ArrowIcon className="btn__arrow" />
        </button>
      ) : (
        <button type="button" className="btn btn--lg btn--block" onClick={add} disabled={soldOut} data-testid="add-to-cart">
          {soldOut ? "Agotado en este color" : reserve ? "Apártala" : "Agregar al carrito"}
        </button>
      )}

      {reserve ? (
        <p className={styles.note}>
          No pagas nada: te escribimos cuando salga, con su precio. Sigue en diseño y las fotos están hechas con IA, así que la prenda final puede cambiar.
        </p>
      ) : null}
      {askUrl ? (
        <a href={askUrl} target="_blank" rel="noopener noreferrer" className={styles.ask} data-testid="ask-whatsapp">
          <WhatsAppIcon size={20} /> ¿Dudas? Pregúntanos
          <span className="sr-only"> por WhatsApp, se abre en otra pestaña</span>
        </a>
      ) : null}
    </div>
  );
}
