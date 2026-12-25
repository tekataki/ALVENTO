"use client";

import Link from "next/link";
import { useRef } from "react";
import { Luz, luzDe, Orbita } from "@/components/garment/Escenario";
import { Giro, type GiroHandle } from "@/components/giro/Giro";
import { Photo } from "@/components/Photo";
import { Price } from "@/components/product/Price";
import { QuickSizes } from "@/components/product/QuickSizes";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { checkPurchasable, colorAvailability, dropOf, variantsOfColor, type Availability } from "@/lib/catalog/queries";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { getMedia } from "@/lib/media";
import { productHref } from "@/lib/routes";
import fundido from "./Fundido.module.css";
import styles from "./ProductCard.module.css";

/** Retícula: 1 columna en celular, 2 en tableta y 4 en compu, de orilla a orilla. */
const CARD_SIZES = "(max-width: 599px) 92vw, (max-width: 1099px) 46vw, 24vw";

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
  /** Nivel del nombre: h2 bajo un h1 de página, h3 dentro de una sección. */
  titleAs?: "h2" | "h3";
  /** Al llegar a la pantalla da una vuelta completa: se entiende que se puede girar. */
  entrance?: boolean;
  /** Orden en la fila: escalona la vuelta y desfasa el vaivén. */
  index?: number;
}

/**
 * Tarjeta de compra. La prenda flota en su luz y se gira con el dedo o con el mouse. Debajo,
 * nombre, precio y las tallas: tocar una la agrega al carrito, sin pasos intermedios. Las piezas
 * del próximo drop se ven igual; en lugar de precio dicen "Apártala".
 */
export function ProductCard({
  product,
  color,
  priority = false,
  sizes = CARD_SIZES,
  titleAs = "h3",
  entrance = false,
  index = 0,
}: Props) {
  const { catalog, allowReference } = useStore();
  const cardRef = useRef<HTMLElement>(null);
  const garmentRef = useRef<GiroHandle>(null);

  const cutout = color.cutout ?? null;
  const href = productHref(product.slug, color.id);
  const checks = variantsOfColor(product, color.id).map((v) => checkPurchasable(catalog, product, v, allowReference));
  const reserve = checks.some((c) => c.ok && c.reserve);
  const closed = !checks.length || checks.every((c) => !c.ok && (c.reason === "not_published" || c.reason === "drop_not_live"));
  const availability = colorAvailability(product, color.id);
  const chip = reserve || closed ? undefined : STATUS_CHIP[availability];
  const Title = titleAs;
  const label = `${product.name}, ${color.name}`;
  const alt = getMedia(color.images[0])?.alt ?? label;

  return (
    <article ref={cardRef} className={styles.card} data-testid="product-card" data-availability={reserve ? "upcoming" : availability}>
      <div className={styles.stage} data-escenario="">
        {!cutout ? (
          <Link href={href} className={`${styles.photo} ${fundido.fundido}`} aria-label={`Ver ${label}`} tabIndex={-1} draggable={false}>
            <Photo id={color.images[0] ?? ""} sizes={sizes} priority={priority} className={styles.picture} imgClassName={styles.img} />
          </Link>
        ) : (
          <>
            <Luz tono={luzDe(dropOf(catalog, product))} priority={priority} />
            <Orbita className={styles.orbit} />
            <div className={styles.piece}>
              {/* La cara principal es la de la primera foto: en Norte y Piloto manda la espalda. */}
              <Giro
                ref={garmentRef}
                front={cutout.front}
                back={cutout.back}
                alt={alt}
                label={label}
                sizes={sizes}
                priority={priority}
                initial={color.images[0] === cutout.back ? "back" : "front"}
                phase={(index % 4) * 1.7}
                demo={entrance}
                hover
              />
            </div>
          </>
        )}
      </div>

      <div className={styles.meta}>
        <Title className={styles.name}>
          <Link href={href} className={styles.link}>
            {product.name}
            <ArrowIcon size={17} className={styles.arrow} />
          </Link>
        </Title>
        <p className={styles.price} data-reserve={reserve ? "" : undefined} data-testid="card-price">
          {reserve ? "Apártala" : closed ? "Próximamente" : <Price product={product} allowReference={allowReference} showReference={false} />}
        </p>
        {product.colors.length > 1 || chip ? (
          <p className={styles.detail}>
            {product.colors.length > 1 ? <span>{color.name}</span> : null}
            {chip ? (
              <span className={styles.chip} data-kind={availability}>
                {chip}
              </span>
            ) : null}
          </p>
        ) : null}
      </div>

      {closed ? null : <QuickSizes className={styles.buy} product={product} color={color} source={() => garmentRef.current?.visible() ?? cardRef.current?.querySelector("img") ?? null} />}
    </article>
  );
}
