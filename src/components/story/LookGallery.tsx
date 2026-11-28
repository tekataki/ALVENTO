"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon, ArrowUpRightIcon, CloseIcon, EyeIcon, PlusIcon } from "@/components/ui/icons";
import { gsap, MOTION_OK, useGSAP } from "@/lib/motion";
import styles from "./ShopTheLook.module.css";

/** Prenda de un look, ya resuelta en el servidor (solo fichas publicadas). */
export interface LookItem {
  key: string;
  productId: string;
  colorId: string;
  name: string;
  colorName: string;
  href: string;
  thumb: string | null;
  priceText: string;
  reference: boolean;
  x: number;
  y: number;
}

export interface LookView {
  id: string;
  title: string;
  caption: string;
  image: string;
  /** Proporción real de la foto ("1024 / 1536"): sin recorte, los puntos caen en su lugar. */
  ratio: string;
  items: LookItem[];
}

const SIZES = {
  home: "(max-width: 767px) 80vw, (max-width: 1023px) 46vw, 31vw",
  page: "(max-width: 767px) 100vw, (max-width: 1199px) 48vw, 32vw",
} as const;

const position = (item: LookItem) => ({ "--x": item.x, "--y": item.y }) as CSSProperties;

/**
 * Foto angosta: la tarjeta ocupa una franja arriba o abajo de la foto. Va arriba si algún
 * punto del look cae en la mitad baja, así no tapa el otro punto (p. ej. el del pants).
 */
const cardBand = (items: LookItem[]) => (items.some((item) => item.y > 55) ? "top" : "bottom");

/**
 * Fotos de look con puntos pulsantes sobre cada prenda. Al tocar un punto se abre
 * una tarjeta (popover no modal) con miniatura, precio o "Por cotizar", vista rápida
 * y enlace a la ficha. Escape o tocar fuera la cierran; el foco vuelve al punto.
 * Debajo de cada foto, las mismas prendas como enlaces (también sin JavaScript).
 */
export function LookGallery({ looks, variant }: { looks: LookView[]; variant: "home" | "page" }) {
  const { openQuickView, panel } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const ref = useRef<HTMLUListElement>(null);

  // Cierre con Escape, tocando fuera o llevando el foco a otra parte (mientras no haya
  // un panel de la tienda encima, p. ej. la vista rápida abierta desde la tarjeta).
  useEffect(() => {
    if (!open || panel) return;
    // Dentro de la tarjeta, del punto o de un diálogo de la tienda (vista rápida, guía de tallas).
    const inside = (node: EventTarget | null) => node instanceof Element && node.closest(`[data-look-key="${open}"], dialog`) !== null;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const hadFocus = inside(document.activeElement);
      setOpen(null);
      if (hadFocus) document.getElementById(`spot-${open}`)?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!inside(event.target)) setOpen(null);
    };
    const onFocus = (event: FocusEvent) => {
      if (!inside(event.target)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("focusin", onFocus);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("focusin", onFocus);
    };
  }, [open, panel]);

  // Entrada: la foto se asienta (escala) y los puntos aparecen uno a uno.
  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        root.querySelectorAll<HTMLElement>("[data-look]").forEach((look) => {
          const photo = look.querySelector<HTMLElement>("[data-look-photo]");
          const spots = look.querySelectorAll<HTMLElement>("[data-spot]");
          const tl = gsap.timeline({ scrollTrigger: { trigger: look, start: "top 85%", once: true } });
          if (photo) tl.from(photo, { scale: 1.08, duration: 1.4, ease: "alvento" }, 0);
          if (spots.length) tl.from(spots, { scale: 0, opacity: 0, duration: 0.6, stagger: 0.12, ease: "back.out(2)" }, 0.45);
        });
      });
      return () => mm.revert();
    },
    { scope: ref },
  );

  const close = (key: string) => {
    setOpen(null);
    document.getElementById(`spot-${key}`)?.focus();
  };

  return (
    <ul ref={ref} className={styles.looks} data-variant={variant}>
      {looks.map((look) => (
        <li key={look.id} className={styles.look} data-look>
          <figure className={styles.figure}>
            <div className={styles.frame} style={{ aspectRatio: look.ratio }}>
              <div className={styles.photo}>
                <div className={styles.photoInner} data-look-photo>
                  <Photo id={look.image} sizes={SIZES[variant]} imgClassName={styles.img} />
                </div>
              </div>

              {look.items.map((item) => {
                const isOpen = open === item.key;
                return (
                  <Fragment key={item.key}>
                    <button
                      type="button"
                      id={`spot-${item.key}`}
                      className={styles.spot}
                      style={{ left: `${item.x}%`, top: `${item.y}%` }}
                      aria-label={`${item.name} ${item.colorName}`}
                      aria-haspopup="dialog"
                      aria-expanded={isOpen}
                      aria-controls={`card-${item.key}`}
                      data-look-key={item.key}
                      data-hover={hovered === item.key ? "" : undefined}
                      data-spot
                      data-testid="look-hotspot"
                      onClick={() => setOpen(isOpen ? null : item.key)}
                    >
                      <span className={styles.spotCore} aria-hidden="true">
                        <PlusIcon size={14} />
                      </span>
                    </button>

                    <div
                      id={`card-${item.key}`}
                      role="dialog"
                      aria-label={`${item.name}, ${item.colorName}`}
                      className={styles.card}
                      style={position(item)}
                      data-side={item.x >= 50 ? "left" : "right"}
                      data-vpos={cardBand(look.items)}
                      data-look-key={item.key}
                      data-testid="look-card"
                      hidden={!isOpen}
                    >
                      {item.thumb ? (
                        <div className={styles.thumb}>
                          <Photo id={item.thumb} sizes="72px" alt="" imgClassName={styles.thumbImg} />
                        </div>
                      ) : null}
                      <div className={styles.cardInfo}>
                        <p className={styles.cardName}>{item.name}</p>
                        <p className={styles.cardColor}>{item.colorName}</p>
                        <p className={styles.cardPrice}>
                          {item.priceText}
                          {item.reference ? (
                            <span className="tag" title="Precio de referencia del plan; no es definitivo">
                              Referencia
                            </span>
                          ) : null}
                        </p>
                      </div>
                      <div className={styles.cardActions}>
                        <button
                          type="button"
                          className={`btn btn--sm ${styles.cardBtn}`}
                          aria-label={`Vista rápida de ${item.name}, ${item.colorName}`}
                          aria-haspopup="dialog"
                          data-testid="look-quick-view"
                          onClick={(event) =>
                            openQuickView(
                              {
                                productId: item.productId,
                                colorId: item.colorId,
                                sourceImage: event.currentTarget.closest("[role=dialog]")?.querySelector<HTMLElement>("img") ?? null,
                              },
                              event.currentTarget,
                            )
                          }
                        >
                          <EyeIcon size={16} />
                          <RollLabel>Vista rápida</RollLabel>
                        </button>
                        <Link href={item.href} className={`btn btn--sm btn--ghost ${styles.cardBtn}`}>
                          <RollLabel>Ver prenda</RollLabel>
                          <ArrowIcon className="btn__arrow" size={16} />
                        </Link>
                      </div>
                      <button type="button" className={styles.cardClose} aria-label="Cerrar" onClick={() => close(item.key)}>
                        <CloseIcon size={16} />
                      </button>
                    </div>
                  </Fragment>
                );
              })}
            </div>

            <figcaption className={styles.caption}>
              <span className={`mono ${styles.lookTitle}`}>{look.title}</span>
              <span className={`serif ${styles.lookCaption}`}>{look.caption}</span>
            </figcaption>
          </figure>

          {look.items.length ? (
            <ul className={styles.pills} aria-label={`Prendas del ${look.title}`}>
              {look.items.map((item) => (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    className={styles.pill}
                    onPointerEnter={() => setHovered(item.key)}
                    onPointerLeave={() => setHovered(null)}
                    onFocus={() => setHovered(item.key)}
                    onBlur={() => setHovered(null)}
                  >
                    <span className={styles.pillName}>
                      {item.name} · {item.colorName}
                    </span>{" "}
                    <span className={styles.pillPrice}>{item.priceText}</span>
                    <ArrowUpRightIcon size={14} className={styles.pillArrow} />
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
