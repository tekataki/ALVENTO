"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/Photo";
import { Price, QUOTE_LABEL } from "@/components/product/Price";
import { useStore } from "@/components/store/StoreProvider";
import { CheckIcon, EyeIcon, PlusIcon } from "@/components/ui/icons";
import {
  availabilityOf,
  checkPurchasable,
  colorAvailability,
  dropOf,
  priceOf,
  variantsOfColor,
  type Availability,
} from "@/lib/catalog/queries";
import type { Product, ProductColor, Variant } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import { FINE_POINTER, gsap, prefersReducedMotion } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import styles from "./ProductCard.module.css";

/** Retícula: 2 columnas en móvil y tableta, 4 en escritorio. */
export const CARD_SIZES = "(max-width: 899px) 50vw, (max-width: 1680px) 25vw, 420px";

/** Chips de estado sobre la foto (las existencias vienen del catálogo). */
const STATUS_CHIP: Partial<Record<Availability, string>> = {
  low: "Pocas piezas",
  sold_out: "Agotado",
  unavailable: "No disponible",
};

interface Props {
  product: Product;
  color: ProductColor;
  priority?: boolean;
  sizes?: string;
  /** Fotos en orden de tarjeta (portada primero). Por defecto, la galería del color. */
  images?: string[];
  /** Barra "Agregar rápido" por talla (solo puntero fino). */
  quickAdd?: boolean;
  /** Nivel del nombre: h2 bajo un h1 de página, h3 dentro de una sección. */
  titleAs?: "h2" | "h3";
  /**
   * Galería deslizable en táctil. Apágala en filas que ya se deslizan de lado
   * ("Completa el look"): dos scrolls horizontales anidados atrapan el gesto.
   */
  swipe?: boolean;
}

type Flash = { size: string; kind: "added" | "limit" | "blocked"; text: string };

/**
 * Tarjeta de producto × color. Escritorio: segunda foto en hover (fundido + zoom) y
 * barra de tallas para agregar sin salir del catálogo. Táctil: galería deslizable y
 * botón "+" siempre visible que abre la vista rápida.
 */
export function ProductCard({
  product,
  color,
  priority = false,
  sizes = CARD_SIZES,
  images: imagesProp,
  quickAdd = true,
  titleAs = "h3",
  swipe = true,
}: Props) {
  const { catalog, allowReference, openQuickView, addToCart } = useStore();
  const cardRef = useRef<HTMLElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const flashTimer = useRef<number | undefined>(undefined);
  const lastCover = useRef<string | null>(null);
  const [slide, setSlide] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);

  const images = (imagesProp?.length ? imagesProp : color.images).slice(0, 3);
  const cover = images[0] ?? null;
  const href = productHref(product.slug, color.id);
  const availability = colorAvailability(product, color.id);
  const drop = dropOf(catalog, product);
  const quote = priceOf(product, null, allowReference).cents === null;
  const variants = variantsOfColor(product, color.id);
  const sample = variants[0];
  const sampleCheck = sample ? checkPurchasable(catalog, product, sample, allowReference) : null;
  // Bloqueos de toda la prenda (no publicada o drop cerrado): sin agregar rápido.
  const productBlocked = !sampleCheck || (!sampleCheck.ok && (sampleCheck.reason === "not_published" || sampleCheck.reason === "drop_not_live"));
  const canQuickAdd = quickAdd && !productBlocked;
  const allSoldOut = variants.length > 0 && variants.every((v) => availabilityOf(v) === "sold_out");
  const Title = titleAs;

  const statusChip = STATUS_CHIP[availability];
  const srStatus = [drop?.code, statusChip, product.colors.length > 1 ? `${product.colors.length} colores` : null].filter(Boolean).join(". ");

  // Galería táctil: punto activo según el desplazamiento.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => setSlide(Math.round(track.scrollLeft / Math.max(1, track.clientWidth)));
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, []);

  // Cambio de portada (Para ella / Para él): la nueva foto entra con un fundido.
  useEffect(() => {
    const previous = lastCover.current;
    lastCover.current = cover;
    if (previous === null || previous === cover) return;
    const track = trackRef.current;
    if (track) track.scrollLeft = 0;
    if (prefersReducedMotion()) return;
    const frame = mediaRef.current?.querySelector("[data-card-image]")?.closest("picture");
    if (!frame) return;
    const tween = gsap.fromTo(frame, { opacity: 0, scale: 1.05 }, { opacity: 1, scale: 1, duration: 0.7, ease: "alvento", clearProps: "opacity,transform" });
    // Revertir (no solo matar): con otro cambio a media animación la foto sigue en la
    // galería (p. ej. Para ella → Todo) y se quedaba a media opacidad.
    return () => {
      tween.revert();
    };
  }, [cover]);

  useEffect(() => {
    const timer = flashTimer;
    return () => window.clearTimeout(timer.current);
  }, []);

  const showFlash = (next: Flash) => {
    window.clearTimeout(flashTimer.current);
    setFlash(next);
    flashTimer.current = window.setTimeout(() => setFlash(null), next.kind === "added" ? 1700 : 2600);
  };

  // Foto que se ve ahora: la segunda con hover/foco (puntero fino) o la del carrusel (táctil).
  const visibleImage = (): HTMLImageElement | null => {
    const frames = trackRef.current ? Array.from(trackRef.current.querySelectorAll<HTMLImageElement>("img")) : [];
    if (window.matchMedia(FINE_POINTER).matches) {
      // La segunda foto se ve con hover y también con foco dentro de la tarjeta (CSS).
      return frames[1] && cardRef.current?.matches(":hover, :focus-within") ? frames[1] : (frames[0] ?? null);
    }
    return frames[slide] ?? frames[0] ?? null;
  };

  const add = (variant: Variant) => {
    const result = addToCart(variant.id, 1);
    if (result.ok) {
      // Vuela la foto que estás viendo (con hover es la segunda, no la portada).
      void flyToCart(visibleImage() ?? mediaRef.current);
      showFlash({ size: variant.size, kind: "added", text: `Talla ${variant.size} agregada` });
    } else if (result.reason === "limit") {
      showFlash({ size: variant.size, kind: "limit", text: `No hay más piezas en ${variant.size}` });
    } else {
      showFlash({ size: variant.size, kind: "blocked", text: result.reason === "sold_out" ? `${variant.size} agotada` : "No disponible" });
    }
  };

  // La foto visible viaja a la vista rápida (y la galería empieza en ella).
  const openQuick = (trigger: HTMLButtonElement) => {
    openQuickView({ productId: product.id, colorId: color.id, sourceImage: visibleImage() }, trigger);
  };

  return (
    <article ref={cardRef} className={styles.card} data-testid="product-card" data-availability={availability} data-swipe={swipe ? undefined : "off"}>
      <div ref={mediaRef} className={styles.media}>
        <Link href={href} className={styles.imageLink} tabIndex={-1} aria-hidden="true" draggable={false}>
          <div ref={trackRef} className={styles.track}>
            {images.map((id, i) => (
              <Photo
                key={id}
                id={id}
                sizes={sizes}
                priority={priority && i === 0}
                alt={i === 0 ? undefined : ""}
                className={styles.frame}
                imgClassName={styles.img}
                draggable={false}
                data-card-image={i === 0 ? "" : undefined}
                data-media-id={id}
              />
            ))}
          </div>
        </Link>

        {images.length > 1 ? (
          <div className={styles.dots} aria-hidden="true">
            {images.map((id, i) => (
              <span key={id} data-active={i === slide ? "" : undefined} />
            ))}
          </div>
        ) : null}

        <div className={styles.chips} aria-hidden="true">
          {drop ? <span className={`chip ${styles.chip}`}>{drop.code}</span> : null}
          {quote ? <span className={`chip chip--light ${styles.chip}`}>{QUOTE_LABEL}</span> : null}
          {statusChip ? (
            <span className={`chip chip--light ${styles.chip}`} data-state={availability}>
              {statusChip}
            </span>
          ) : null}
        </div>

        <button
          type="button"
          className={styles.quick}
          aria-label={`Vista rápida: ${product.name}, ${color.name}`}
          aria-haspopup="dialog"
          data-testid="quick-view-btn"
          data-tip="Vista rápida"
          data-lift={canQuickAdd ? "" : undefined}
          onClick={(e) => openQuick(e.currentTarget)}
        >
          <PlusIcon size={20} className={styles.iconTouch} />
          <EyeIcon size={19} className={styles.iconFine} />
        </button>

        {canQuickAdd ? (
          <div
            className={styles.quickAdd}
            role="group"
            aria-label={`Agregar rápido: ${product.name}, ${color.name}`}
            data-testid="quick-add"
            data-flash={flash?.kind}
          >
            <span key={flash?.text ?? "idle"} className={styles.quickAddLabel} aria-hidden="true">
              {flash?.text ?? (allSoldOut ? "Agotado" : "Agregar rápido")}
            </span>
            <span className={styles.sizes}>
              {variants.map((v) => {
                const state = availabilityOf(v);
                const disabled = state === "sold_out" || state === "unavailable";
                const added = flash?.size === v.size && flash.kind === "added";
                return (
                  <button
                    key={v.id}
                    type="button"
                    className={styles.sizePill}
                    disabled={disabled}
                    data-flash={flash?.size === v.size ? flash.kind : undefined}
                    aria-label={disabled ? `Talla ${v.size}, agotada` : `Agregar talla ${v.size} al carrito`}
                    data-testid={`card-size-${v.size}`}
                    onClick={() => add(v)}
                  >
                    {added ? <CheckIcon size={15} /> : v.size}
                  </button>
                );
              })}
            </span>
          </div>
        ) : null}
      </div>

      <div className={styles.meta}>
        <Title className={styles.name}>
          <Link href={href} className={styles.nameLink}>
            {product.name}
          </Link>
        </Title>
        <div className={styles.colorRow}>
          <p className={styles.color}>{color.name}</p>
          {product.colors.length > 1 ? (
            <span className={styles.swatches} aria-hidden="true">
              {product.colors.map((c) => (
                <span key={c.id} className={styles.swatch} style={{ background: c.swatch }} data-active={c.id === color.id ? "" : undefined} />
              ))}
            </span>
          ) : null}
        </div>
        <p className={styles.price} data-testid="card-price">
          <Price product={product} allowReference={allowReference} />
        </p>
        {srStatus ? <p className="sr-only">{srStatus}.</p> : null}
      </div>
    </article>
  );
}
