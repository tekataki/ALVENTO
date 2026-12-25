"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { Orbita } from "@/components/garment/Escenario";
import { Garment, type GarmentHandle, type Side } from "@/components/garment/Garment";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/product/Price";
import { QuickSizes } from "@/components/product/QuickSizes";
import { useStore } from "@/components/store/StoreProvider";
import { checkPurchasable, colorAvailability, dropOf, variantsOfColor, type Availability } from "@/lib/catalog/queries";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { wantMessage, whatsappLink } from "@/lib/checkout/whatsapp";
import { getMedia } from "@/lib/media";
import { FINE_POINTER, gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import styles from "./ProductCard.module.css";

/** Retícula: 2 columnas en celular y tableta, 4 en compu. */
export const CARD_SIZES = "(max-width: 899px) 48vw, (max-width: 1680px) 24vw, 400px";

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
  /** Foto con modelo en lugar de la prenda ("Puesta en ella" / "Puesta en él"). */
  photo?: string | null;
  /** Nivel del nombre: h2 bajo un h1 de página, h3 dentro de una sección. */
  titleAs?: "h2" | "h3";
  /** Sin caja propia: la prenda flota sobre el fondo de la sección. */
  bare?: boolean;
  /** Al llegar a la pantalla entra de espaldas y se voltea. */
  entrance?: boolean;
  /** Orden en la fila: escalona la entrada y desfasa el vaivén. */
  index?: number;
}

/**
 * Tarjeta de compra. La prenda flota y, al pasar el cursor o tocar "Ver espalda", se da la
 * vuelta. Debajo, las tallas: tocar una la agrega al carrito, sin pasos intermedios.
 * Las piezas de un drop que no ha abierto se apartan con "Avísame", por WhatsApp.
 */
export function ProductCard({
  product,
  color,
  priority = false,
  sizes = CARD_SIZES,
  photo = null,
  titleAs = "h3",
  bare = false,
  entrance = false,
  index = 0,
}: Props) {
  const { catalog, allowReference } = useStore();
  const cardRef = useRef<HTMLElement>(null);
  const garmentRef = useRef<GarmentHandle>(null);

  const cutout = color.cutout ?? null;
  // La cara principal es la de la primera foto: en Norte y Piloto manda la espalda.
  const home: Side = cutout && color.images[0] === cutout.back ? "back" : "front";
  const [side, setSide] = useState<Side>(home);
  const [turns, setTurns] = useState(0);
  const other: Side = home === "front" ? "back" : "front";

  const href = productHref(product.slug, color.id);
  const drop = dropOf(catalog, product);
  const variants = variantsOfColor(product, color.id);
  const sample = variants[0];
  const check = sample ? checkPurchasable(catalog, product, sample, allowReference) : null;
  const upcoming = Boolean(check && !check.ok && check.reason === "drop_not_live");
  const blocked = !check || (!check.ok && check.reason === "not_published");
  const availability = colorAvailability(product, color.id);
  const chip = upcoming ? undefined : STATUS_CHIP[availability];
  const Title = titleAs;
  const label = `${product.name}, ${color.name}`;

  const { phone, status } = catalog.settings.whatsapp;
  const wantUrl = upcoming && status === "confirmed" ? whatsappLink(phone, wantMessage(product.name, color.name, drop?.code)) : null;

  const turn = (to?: Side) => {
    const next = garmentRef.current?.turn(to);
    if (!next) return;
    setSide(next);
    setTurns((n) => n + 1);
  };

  // Entrada: llega de espaldas y se voltea, una tras otra.
  useEffect(() => {
    const card = cardRef.current;
    if (!entrance || !card || !cutout) return;
    if (prefersReducedMotion()) {
      garmentRef.current?.turn(home);
      return;
    }
    let call: gsap.core.Tween | null = null;
    const trigger = ScrollTrigger.create({
      trigger: card,
      start: "top 78%",
      once: true,
      onEnter: () => {
        call = gsap.delayedCall(0.12 + (index % 4) * 0.13, () => garmentRef.current?.turn(home));
      },
    });
    return () => {
      trigger.kill();
      call?.kill();
    };
  }, [entrance, cutout, home, index]);

  // Cursor: la prenda se voltea al pasar y regresa al salir.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !cutout || photo || !window.matchMedia(FINE_POINTER).matches) return;
    const stage = card.querySelector<HTMLElement>("[data-escenario]");
    if (!stage) return;
    const go = (to: Side) => () => {
      setSide(garmentRef.current?.turn(to) ?? to);
      setTurns((n) => n + 1);
    };
    const enter = go(other);
    const leave = go(home);
    stage.addEventListener("pointerenter", enter);
    stage.addEventListener("pointerleave", leave);
    return () => {
      stage.removeEventListener("pointerenter", enter);
      stage.removeEventListener("pointerleave", leave);
    };
  }, [cutout, photo, home, other]);

  const showPhoto = photo && getMedia(photo) ? photo : null;

  return (
    <article ref={cardRef} className={styles.card} data-bare={bare ? "" : undefined} data-testid="product-card" data-availability={upcoming ? "upcoming" : availability}>
      <div className={styles.stage} data-escenario="">
        {cutout && !showPhoto ? <Orbita key={turns} /> : null}
        <div className={styles.piece} data-hidden={showPhoto ? "" : undefined}>
          {cutout ? (
            <Garment
              ref={garmentRef}
              front={cutout.front}
              back={cutout.back}
              alt={getMedia(color.images[0])?.alt ?? label}
              sizes={sizes}
              priority={priority}
              initial={entrance ? other : home}
              phase={index * 1.7}
            />
          ) : (
            <Photo id={color.images[0] ?? ""} sizes={sizes} priority={priority} className={styles.photo} imgClassName={styles.photoImg} />
          )}
        </div>
        {showPhoto ? (
          <Photo key={showPhoto} id={showPhoto} sizes={sizes} className={`${styles.photo} ${styles.worn}`} imgClassName={styles.photoImg} />
        ) : null}

        <Link href={href} className={styles.cover} tabIndex={-1} aria-hidden="true" draggable={false} />

        {cutout && !showPhoto ? (
          <button
            type="button"
            className={styles.turn}
            data-testid="turn-btn"
            aria-label={side === "front" ? `Ver espalda: ${label}` : `Ver frente: ${label}`}
            onClick={() => turn()}
          >
            <span>{side === "front" ? "Ver espalda" : "Ver frente"}</span>
          </button>
        ) : null}
      </div>

      <div className={styles.meta}>
        <Title className={styles.name}>
          <Link href={href} className={styles.nameLink}>
            {product.name}
          </Link>
        </Title>
        <p className={styles.price} data-testid="card-price">
          {upcoming ? "Próximamente" : <Price product={product} allowReference={allowReference} showReference={false} />}
        </p>
        <p className={styles.color}>
          <span className={styles.swatch} style={{ background: color.swatch }} aria-hidden="true" />
          {color.name}
        </p>
        {chip ? (
          <p className={styles.chip} data-kind={availability}>
            {chip}
          </p>
        ) : null}
      </div>

      {upcoming ? (
        wantUrl ? (
          <a href={wantUrl} target="_blank" rel="noopener noreferrer" className={styles.want} data-testid="want-btn">
            <Estrella className={styles.wantStar} />
            Avísame
            <span className="sr-only"> cuando salga: {label}. Abre WhatsApp en otra pestaña</span>
          </a>
        ) : null
      ) : blocked ? null : (
        <QuickSizes className={styles.buy} product={product} color={color} hint source={() => garmentRef.current?.visible() ?? cardRef.current?.querySelector("img") ?? null} />
      )}
    </article>
  );
}
