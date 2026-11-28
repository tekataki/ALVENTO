"use client";

import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { BagIcon, CheckIcon, InfoIcon, MinusIcon, PlusIcon, RulerIcon, WhatsAppIcon } from "@/components/ui/icons";
import {
  availabilityLabel,
  availabilityOf,
  blockReasonLabel,
  checkPurchasable,
  colorOf,
  dropOf,
  priceOf,
  variantsOfColor,
} from "@/lib/catalog/queries";
import type { Product, SizeCode, Variant } from "@/lib/catalog/types";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { pulseCart } from "@/lib/fly-to-cart";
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
  /**
   * Vuelo al carrito tras agregar. Recibe el origen cuando lo hay (miniatura de la barra
   * fija); si es null, el padre usa la foto activa de su galería.
   */
  onFly?: (source: Element | null) => void;
  /** Barra fija inferior en móvil con precio y "Agregar" (ficha). */
  stickyBar?: boolean;
  /** Contenido bajo los botones de compra (materiales en la ficha). */
  children?: ReactNode;
}

type AddState = "idle" | "adding" | "added";

const MAX_PER_LINE = 10;
/** La barra fija solo existe en móvil y tableta (el CSS la oculta desde 900 px). */
const BAR_MEDIA = "(max-width: 899px)";

export function VariantPicker({ product, colorId, onColorChange, compact = false, headingLevel = "h1", titleId, onFly, stickyBar = false, children }: Props) {
  const { catalog, allowReference, addToCart, lines, openSizeGuide, openPanel } = useStore();
  const uid = useId();
  const color = colorOf(product, colorId);
  const variants = useMemo(() => variantsOfColor(product, color.id), [product, color.id]);
  const [size, setSize] = useState<SizeCode | null>(null);
  const [qty, setQty] = useState(1);
  const [addState, setAddState] = useState<AddState>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const [barVisible, setBarVisible] = useState(false);
  const [barOpen, setBarOpen] = useState(false);
  const sizeGroupRef = useRef<HTMLFieldSetElement>(null);
  const buyRowRef = useRef<HTMLDivElement>(null);
  const barThumbRef = useRef<HTMLSpanElement>(null);
  const barSizesRef = useRef<HTMLDivElement>(null);
  const barBtnRef = useRef<HTMLButtonElement>(null);
  const timers = useRef<number[]>([]);
  const drop = dropOf(catalog, product);
  const category = catalog.categories.find((c) => c.id === product.category);

  const selected = variants.find((v) => v.size === size) ?? null;
  const check = selected ? checkPurchasable(catalog, product, selected, allowReference) : null;
  const inCart = selected ? (lines.find((l) => l.variantId === selected.id)?.quantity ?? 0) : 0;
  const maxQty = check?.ok ? Math.max(0, Math.min(check.maxQuantity, MAX_PER_LINE) - inCart) : 1;
  const qtyValue = Math.min(qty, Math.max(1, maxQty));
  const quote = priceOf(product, selected, allowReference).cents === null;
  const allSoldOut = variants.length > 0 && variants.every((v) => {
    const state = availabilityOf(v);
    return state === "sold_out" || state === "unavailable";
  });

  // Bloqueos de toda la prenda (no publicada o drop cerrado). El precio ya no bloquea:
  // sin precio confirmado se pide "por cotizar".
  const productBlock = (() => {
    const sample = variants[0];
    if (!sample) return "unavailable" as const;
    const c = checkPurchasable(catalog, product, sample, allowReference);
    if (!c.ok && (c.reason === "drop_not_live" || c.reason === "not_published")) return c.reason;
    return null;
  })();
  const blockedLabel =
    productBlock === "drop_not_live" ? "Disponible al abrir el drop" : productBlock === "not_published" ? "Próximamente" : productBlock === "unavailable" ? "No disponible" : null;

  const phone = catalog.settings.whatsapp.status === "confirmed" ? catalog.settings.whatsapp.phone : null;
  const askUrl = whatsappLink(phone, `Hola, ALVENTO 👋 Me interesa ${product.name} en ${color.name}${selected ? `, talla ${selected.size}` : ""}.`);

  useEffect(() => {
    const pending = timers;
    return () => pending.current.forEach((t) => window.clearTimeout(t));
  }, []);

  // Barra fija (solo móvil): aparece cuando el botón principal ya quedó arriba y se retira
  // al llegar a "Completa el look" ([data-buy-bar-stop]; sin él, el pie). Se mide la
  // posición real en cada scroll: con IntersectionObserver un salto (ancla, buscar en la
  // página, volver a la ficha) de un lado al otro sin cruzar la pantalla dejaba el estado
  // viejo, y en escritorio marcaba html[data-buy-bar] con la barra oculta.
  useEffect(() => {
    if (!stickyBar || blockedLabel) return;
    const row = buyRowRef.current;
    if (!row) return;
    const mobile = window.matchMedia(BAR_MEDIA);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const stop = document.querySelector("[data-buy-bar-stop], footer");
      const passed = row.getBoundingClientRect().bottom < 0;
      const stopped = stop ? stop.getBoundingClientRect().top < window.innerHeight * 0.88 : false;
      const visible = mobile.matches && passed && !stopped;
      setBarVisible(visible);
      if (!visible) setBarOpen(false);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    mobile.addEventListener("change", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      mobile.removeEventListener("change", schedule);
    };
  }, [stickyBar, blockedLabel]);

  // El aviso flotante (toast) puede subir sobre la barra: html[data-buy-bar].
  useEffect(() => {
    if (!stickyBar) return;
    const html = document.documentElement;
    if (barVisible) html.setAttribute("data-buy-bar", "");
    else html.removeAttribute("data-buy-bar");
    return () => html.removeAttribute("data-buy-bar");
  }, [barVisible, stickyBar]);

  const later = (fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  };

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

  const commit = (variant: Variant, quantity: number, source: Element | null) => {
    setMessage(null);
    const result = addToCart(variant.id, quantity);
    if (result.ok) {
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current = [];
      setAddState("adding");
      setQty(1);
      if (onFly) onFly(source);
      else pulseCart();
      later(() => setAddState("added"), 380);
      later(() => setAddState("idle"), 2300);
      if (result.capped) setMessage("Agregamos las piezas disponibles de esta talla.");
    } else if (result.reason === "limit") {
      setMessage("Ya tienes en el carrito todas las piezas disponibles de esta talla.");
    } else {
      setMessage(blockReasonLabel[result.reason]);
    }
  };

  const handleAdd = () => {
    if (!selected) {
      setMessage("Elige una talla para continuar.");
      sizeGroupRef.current?.querySelector<HTMLInputElement>("input:not(:disabled)")?.focus();
      return;
    }
    commit(selected, qtyValue, null);
  };

  const barAdd = () => {
    if (!selected) {
      const opening = !barOpen;
      setBarOpen(opening);
      if (opening) window.requestAnimationFrame(() => barSizesRef.current?.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus());
      return;
    }
    commit(selected, qtyValue, barThumbRef.current);
  };

  // Las tallas de la barra quedan inertes al cerrarse: el foco vuelve al botón "Agregar".
  const closeBarSizes = () => {
    setBarOpen(false);
    barBtnRef.current?.focus({ preventScroll: true });
  };

  const barPick = (variant: Variant) => {
    setSize(variant.size);
    closeBarSizes();
    commit(variant, 1, barThumbRef.current);
  };

  const Heading = headingLevel;
  const full = selected !== null && maxQty <= 0;
  const addDisabled = allSoldOut || Boolean(selected && check && !check.ok) || full;

  const addLabel =
    addState === "adding" ? (
      <>
        <span className={styles.spinner} aria-hidden="true" />
        Agregando…
      </>
    ) : addState === "added" ? (
      <>
        Agregado <CheckIcon className={styles.check} />
      </>
    ) : allSoldOut ? (
      "Agotado en este color"
    ) : full ? (
      "Ya está en tu carrito"
    ) : (
      <>
        <BagIcon size={19} />
        <RollLabel>Agregar al carrito</RollLabel>
      </>
    );

  return (
    <div className={styles.picker} data-compact={compact ? "" : undefined}>
      <div className={styles.head}>
        <div className={styles.kicker}>
          {drop ? <span className={`chip ${styles.dropChip}`}>{drop.code}</span> : null}
          {category ? <span className="label muted">{category.singular}</span> : null}
        </div>
        <Heading id={titleId} className={styles.name}>
          {product.name}
        </Heading>
        <div className={styles.priceRow}>
          <p className={styles.price} data-testid="product-price">
            <Price product={product} variant={selected} allowReference={allowReference} />
          </p>
          {quote ? (
            <p className={styles.quoteNote}>
              <InfoIcon size={16} aria-hidden="true" />
              El precio se confirma por WhatsApp
            </p>
          ) : null}
        </div>
        {!compact ? <p className={`${styles.summary} muted`}>{product.summary}</p> : null}
      </div>

      <fieldset className={styles.group}>
        <legend className={styles.legend}>
          Color <span className={styles.legendValue}>{color.name}</span>
        </legend>
        <div className={styles.colors}>
          {product.colors.map((c) => (
            <label key={c.id} className={styles.colorOption} title={c.name}>
              <input type="radio" name={`${uid}-color`} value={c.id} checked={c.id === color.id} onChange={() => changeColor(c.id)} />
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
        <div className={styles.buy}>
          <div ref={buyRowRef} className={styles.buyRow}>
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
              data-state={addState}
              data-testid="add-to-cart"
              disabled={addDisabled}
            >
              <span className={styles.addInner} key={addState === "idle" ? (full ? "full" : "idle") : addState}>
                {addLabel}
              </span>
            </button>
          </div>

          {askUrl ? (
            <a
              href={askUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={compact ? styles.askLink : `btn btn--ghost btn--block ${styles.ask}`}
              data-testid="ask-whatsapp"
            >
              <WhatsAppIcon size={compact ? 18 : 20} />
              {compact ? "Pregunta por WhatsApp" : <RollLabel>Pregunta por WhatsApp</RollLabel>}
            </a>
          ) : null}
        </div>
      ) : (
        <div className={styles.blocked}>
          <button type="button" className="btn btn--lg btn--block" disabled aria-describedby={`${uid}-blocked`}>
            {blockedLabel}
          </button>
          <p id={`${uid}-blocked`} className="muted">
            {productBlock && productBlock !== "unavailable" ? blockReasonLabel[productBlock] : "Esta prenda no está disponible por ahora."}
          </p>
        </div>
      )}

      <p className={styles.message} role="status" aria-live="polite">
        {message}
      </p>
      {addState !== "idle" && !message ? (
        <p className={styles.addedNote}>
          <CheckIcon size={16} aria-hidden="true" />
          Va en tu carrito.
          <button type="button" className="link" onClick={(e) => openPanel("cart", e.currentTarget)}>
            Ver carrito
          </button>
        </p>
      ) : null}

      {children}

      {stickyBar && !blockedLabel ? (
        <div
          className={styles.bar}
          data-visible={barVisible ? "" : undefined}
          data-open={barOpen ? "" : undefined}
          inert={!barVisible}
          data-testid="buy-bar"
          onKeyDown={(event) => {
            if (event.key === "Escape" && barOpen) {
              event.stopPropagation();
              closeBarSizes();
            }
          }}
        >
          <div ref={barSizesRef} id={`${uid}-bar-sizes`} className={styles.barSizes} role="group" aria-label="Elige tu talla" inert={!barOpen}>
            <p className={styles.barHint}>Elige tu talla</p>
            <div className={styles.barSizeRow}>
              {variants.map((v) => {
                const availability = availabilityOf(v);
                const disabled = availability === "sold_out" || availability === "unavailable";
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={styles.barSize}
                    disabled={disabled}
                    aria-label={disabled ? `Talla ${v.size}, agotada` : `Agregar talla ${v.size}`}
                    data-testid={`bar-size-${v.size}`}
                    onClick={() => barPick(v)}
                  >
                    {v.size}
                  </button>
                );
              })}
            </div>
          </div>
          <div className={styles.barMain}>
            <span ref={barThumbRef} className={styles.barThumb} aria-hidden="true">
              {color.images[0] ? <Photo id={color.images[0]} sizes="56px" alt="" imgClassName={styles.barThumbImg} /> : null}
            </span>
            <div className={styles.barText}>
              <p className={styles.barName}>{product.name}</p>
              <p className={styles.barMeta}>
                <Price product={product} variant={selected} allowReference={allowReference} showReference={false} />
                <span className={styles.barDetail}> · {selected ? `Talla ${selected.size}` : color.name}</span>
              </p>
            </div>
            <button
              ref={barBtnRef}
              type="button"
              className={`btn ${styles.barBtn}`}
              onClick={barAdd}
              data-state={addState}
              aria-expanded={selected ? undefined : barOpen}
              aria-controls={selected ? undefined : `${uid}-bar-sizes`}
              disabled={addDisabled}
              data-testid="buy-bar-add"
            >
              {addState === "adding" ? (
                <span className={styles.spinner} aria-hidden="true" />
              ) : addState === "added" ? (
                <CheckIcon />
              ) : (
                <PlusIcon size={18} />
              )}
              {addState === "added" ? "Agregado" : "Agregar"}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
