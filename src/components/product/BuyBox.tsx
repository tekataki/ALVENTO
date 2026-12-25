"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { availabilityOf, checkPurchasable, colorOf, dropOf, priceOf, soldOutLabel, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, SizeCode } from "@/lib/catalog/types";
import { wantMessage, whatsappLink } from "@/lib/checkout/whatsapp";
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
 * Si es de un drop que no ha abierto, el botón cambia a "Avísame cuando salga", por WhatsApp.
 */
export function BuyBox({ product, colorId, onColorChange, onAdded, headingLevel = "h1", titleId }: Props) {
  const { catalog, allowReference, addToCart, openPanel, openSizeGuide } = useStore();
  const uid = useId();
  const sizesRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<SizeCode | null>(null);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  const color = colorOf(product, colorId);
  const variants = variantsOfColor(product, color.id);
  const selected = variants.find((v) => v.size === size) ?? null;
  const drop = dropOf(catalog, product);
  const sample = variants[0];
  const first = sample ? checkPurchasable(catalog, product, sample, allowReference) : null;
  const upcoming = Boolean(first && !first.ok && first.reason === "drop_not_live");
  const closed = !first || (!first.ok && first.reason === "not_published");
  const soldOut = variants.length > 0 && variants.every((v) => ["sold_out", "unavailable"].includes(availabilityOf(v)));
  const quote = !upcoming && priceOf(product, selected, allowReference).cents === null;

  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = whatsappLink(phone, `Hola, ALVENTO 👋 Tengo una duda de ${product.name} (${color.name.toLowerCase()}${size ? `, talla ${size}` : ""}): `);
  const wantUrl = whatsappLink(phone, wantMessage(product.name, color.name, drop?.code, size));

  // "Listo" dura lo que alguien tarda en verlo; luego se puede agregar otra.
  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => setDone(false), 6000);
    return () => window.clearTimeout(t);
  }, [done]);

  const pickColor = (next: string) => {
    if (size) {
      const v = variantsOfColor(product, next).find((x) => x.size === size);
      if (!v || ["sold_out", "unavailable"].includes(availabilityOf(v))) {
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
  const stock = selected?.stock ?? null;
  const gone = upcoming ? "" : soldOutLabel(variants);

  return (
    <div className={styles.box}>
      <Heading id={titleId} className={styles.name}>
        {product.name}
      </Heading>
      <p className={styles.price} data-testid="product-price">
        {upcoming ? `Próximamente, en el ${drop?.code ?? "siguiente drop"}` : <Price product={product} variant={selected} allowReference={allowReference} />}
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
            <p id={`${uid}-size`}>{upcoming ? "¿Qué talla eres?" : "Talla"}</p>
            {product.sizeGuide ? (
              <button type="button" className={styles.guide} onClick={(e) => openSizeGuide(product.id, e.currentTarget)}>
                Guía de tallas
              </button>
            ) : null}
          </div>
          <div ref={sizesRef} className={styles.sizes} role="radiogroup" aria-labelledby={`${uid}-size`} aria-describedby={`${uid}-msg`}>
            {variants.map((v) => {
              const off = !upcoming && ["sold_out", "unavailable"].includes(availabilityOf(v));
              return (
                <label key={v.id} className={styles.size} data-off={off ? "" : undefined} data-talla="">
                  <input
                    type="radio"
                    name={`${uid}-size`}
                    value={v.size}
                    checked={size === v.size}
                    disabled={off}
                    onChange={() => {
                      setSize(v.size);
                      setMessage("");
                      setDone(false);
                    }}
                    aria-label={off ? `${v.size}, agotada` : v.size}
                    data-testid={`size-${v.size}`}
                  />
                  <span>{v.size}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <p id={`${uid}-msg`} className={styles.message} role="status">
        {message || (stock !== null && stock > 0 && stock <= 2 ? (stock === 1 ? "Queda 1 pieza." : `Quedan ${stock} piezas.`) : gone && !soldOut ? `${gone}.` : "")}
      </p>

      {upcoming ? (
        wantUrl ? (
          <a href={wantUrl} target="_blank" rel="noopener noreferrer" className={`btn btn--lg btn--block ${styles.want}`} data-testid="want-btn">
            <Estrella className={styles.star} />
            Avísame cuando salga
            <span className="sr-only">, abre WhatsApp en otra pestaña</span>
          </a>
        ) : null
      ) : closed ? null : done ? (
        <button type="button" className="btn btn--lg btn--block" onClick={(e) => openPanel("cart", e.currentTarget)} data-testid="view-cart">
          <CheckIcon size={20} /> Listo, ver mi carrito
          <ArrowIcon className="btn__arrow" />
        </button>
      ) : (
        <button type="button" className="btn btn--lg btn--block" onClick={add} disabled={soldOut} data-testid="add-to-cart">
          {soldOut ? "Agotado en este color" : "Agregar al carrito"}
        </button>
      )}

      {upcoming ? (
        <p className={styles.note}>Mándanos el mensaje y te escribimos en cuanto se pueda pedir. Sigue en diseño y las fotos están hechas con IA: la prenda final puede cambiar.</p>
      ) : askUrl ? (
        <a href={askUrl} target="_blank" rel="noopener noreferrer" className={styles.ask} data-testid="ask-whatsapp">
          <WhatsAppIcon size={20} /> ¿Dudas? Pregúntanos
          <span className="sr-only"> por WhatsApp, se abre en otra pestaña</span>
        </a>
      ) : null}
    </div>
  );
}
