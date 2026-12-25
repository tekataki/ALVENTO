"use client";

import Link from "next/link";
import { useRef } from "react";
import { Estrella } from "@/components/brand/Emblema";
import { Garment, type GarmentHandle } from "@/components/garment/Garment";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import type { Drop, Product, ProductColor } from "@/lib/catalog/types";
import { dropOf, publishedProducts } from "@/lib/catalog/queries";
import { wantMessage, whatsappLink } from "@/lib/checkout/whatsapp";
import { FINE_POINTER, gsap, MOTION_OK, ScrollTrigger, useGSAP } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import styles from "./PiezasNuevas.module.css";

/** La foto puesta es la última del color (moto, estudio, gimnasio). */
const worn = (color: ProductColor) => color.images.at(-1) ?? color.images[0] ?? "";

/**
 * Las piezas del próximo drop (#piezas-002). Cada una se enseña puesta y con la prenda
 * recortada encima, por el otro lado; al tocarla se da la vuelta. Todavía no se venden: "Avísame" abre WhatsApp y
 * así se sabe cuál producir primero.
 */
export function PiezasNuevas({ drop }: { drop: Drop }) {
  const { catalog } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const items = publishedProducts(catalog).filter((p) => p.dropId === drop.id);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root) return;
        const cards = Array.from(root.querySelectorAll<HTMLElement>("[data-pieza]"));
        gsap.set(cards, { y: 70, opacity: 0 });
        const batch = ScrollTrigger.batch(cards, {
          start: "top 92%",
          once: true,
          onEnter: (els) => gsap.to(els, { y: 0, opacity: 1, duration: 1, stagger: 0.09, ease: "alvento", clearProps: "transform,opacity" }),
        });
        return () => batch.forEach((t) => t.kill());
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  if (!items.length) return null;

  return (
    <section ref={rootRef} id="piezas-002" className={`${styles.section} on-dark`} data-tone="dark" data-header-dark="" aria-labelledby="piezas-title">
      <div className="container">
        <header className={styles.head}>
          <h2 id="piezas-title" className="titulo">
            ¿Cuál sale primero?
          </h2>
          <p className={styles.lead}>
            Las cuatro siguen en diseño y las fotos están hechas con IA. Dinos cuál quieres y te avisamos en cuanto se pueda pedir.
          </p>
        </header>
      </div>
      <ul className={styles.row}>
        {items.map((product, i) => (
          <Pieza key={product.id} product={product} color={product.colors[0]!} index={i} />
        ))}
      </ul>
    </section>
  );
}

function Pieza({ product, color, index }: { product: Product; color: ProductColor; index: number }) {
  const { catalog } = useStore();
  const garment = useRef<GarmentHandle>(null);
  // La foto enseña una cara; la miniatura, la otra.
  const home = color.cutout && color.images[0] === color.cutout.back ? "back" : "front";
  const other = home === "front" ? "back" : "front";
  const href = productHref(product.slug, color.id);
  const { phone, status } = catalog.settings.whatsapp;
  const want = status === "confirmed" ? whatsappLink(phone, wantMessage(product.name, color.name, dropOf(catalog, product)?.code)) : null;

  const flip = (back: boolean) => {
    if (!window.matchMedia(FINE_POINTER).matches) return;
    garment.current?.turn(back ? home : other);
  };

  return (
    <li className={styles.item} data-pieza="">
      <div className={styles.media} onPointerEnter={() => flip(true)} onPointerLeave={() => flip(false)}>
        <Photo id={worn(color)} sizes="(max-width: 767px) 80vw, (max-width: 1199px) 44vw, 24vw" className={styles.picture} imgClassName={styles.img} />
        <Link href={href} className={styles.cover} aria-label={`${product.name}: ver detalles`} />
        {color.cutout ? (
          <button type="button" className={styles.mini} onClick={() => garment.current?.turn()} aria-label={`Dar la vuelta a la ${product.name}`} data-testid="mini-turn">
            <Garment ref={garment} front={color.cutout.front} back={color.cutout.back} alt="" sizes="150px" initial={other} phase={index * 1.4} noShadow />
          </button>
        ) : null}
      </div>
      <div className={styles.text}>
        <h3 className={styles.name}>
          <Link href={href}>{product.name}</Link>
        </h3>
        <p className={styles.summary}>{product.summary}</p>
      </div>
      {want ? (
        <a href={want} target="_blank" rel="noopener noreferrer" className={`btn btn--light ${styles.want}`} data-testid="want-btn">
          <Estrella className={styles.star} />
          Avísame cuando salga
          <span className="sr-only">: {product.name}. Abre WhatsApp en otra pestaña</span>
        </a>
      ) : null}
    </li>
  );
}
