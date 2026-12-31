"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Recorte } from "@/components/garment/Recorte";
import { Giro, type GiroHandle } from "@/components/giro/Giro";
import { useAlFrente } from "@/components/giro/useAlFrente";
import { Price } from "@/components/product/Price";
import { QuickSizes } from "@/components/product/QuickSizes";
import { useStore } from "@/components/store/StoreProvider";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { getMedia } from "@/lib/media";
import { gsap, MOTION_OK, useGSAP, visibles } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import { asset } from "@/lib/site";
import styles from "./Vitrina.module.css";

export interface Pieza {
  product: Product;
  color: ProductColor;
}

interface Props {
  id: string;
  /** Letrero pintado en la pared: "Drop 001". */
  letrero: string;
  /** Una sola línea: qué se puede hacer aquí. */
  ayuda: string;
  items: Pieza[];
  luz: "pared" | "tarde";
  /** Pieza de un drop que no ha salido: se aparta, no se cobra. */
  apartar?: boolean;
}

const SIZES = "(max-width: 899px) min(92vw, 520px), 25vw";

/**
 * Un drop entero, para girarlo y comprarlo ahí mismo. En compu las cuatro prendas cuelgan en
 * fila; en celular hay una grande que se gira con el dedo y las demás esperan abajo.
 */
export function Vitrina({ id, letrero, ayuda, items, luz, apartar = false }: Props) {
  const { allowReference } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const giros = useRef<Array<GiroHandle | null>>([]);
  const [activa, setActiva] = useState(0);
  const [usada, setUsada] = useState(false);
  const alFrente = useAlFrente(rootRef, "[data-entra]", activa);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root) return;
        const q = (s: string) => root.querySelector<HTMLElement>(s);
        // El letrero se queda atrás y baja más lento que las prendas: da profundidad.
        gsap.fromTo(q("[data-letrero]"), { yPercent: -14 }, { yPercent: 20, ease: "none", scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.4 } });
        // La luz se prende cuando llegas.
        gsap.fromTo(q("[data-luz]"), { opacity: 0.25, scale: 0.92 }, { opacity: 1, scale: 1, ease: "none", scrollTrigger: { trigger: root, start: "top 92%", end: "top 30%", scrub: 0.4 } });
        // En celular solo hay una al frente: las demás están escondidas.
        const pisos = visibles("[data-entra]", root);
        gsap.from(pisos, { y: 90, opacity: 0, duration: 1.1, stagger: 0.09, ease: "alvento", clearProps: "transform,opacity", scrollTrigger: { trigger: root, start: "top 68%", once: true } });
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  const elegir = (i: number) => {
    if (i === activa) {
      giros.current[i]?.turn();
      return;
    }
    setActiva(i);
    // Llega girando, para que se entienda que también se puede mover.
    window.requestAnimationFrame(() => giros.current[i]?.spin());
  };

  return (
    <section ref={rootRef} id={id} className={styles.vitrina} aria-labelledby={`${id}-titulo`} data-testid="vitrina">
      <div className={styles.escena}>
        <picture className={styles.luz} data-luz="">
          <source media="(max-width: 899px)" type="image/avif" srcSet={asset(`/media/luz/${luz}-alta-900.avif`)} />
          <source media="(max-width: 899px)" type="image/webp" srcSet={asset(`/media/luz/${luz}-alta-600.webp`)} />
          <source type="image/avif" srcSet={asset(`/media/luz/${luz}-1920.avif`)} />
          <img src={asset(`/media/luz/${luz}-1280.webp`)} alt="" width={1920} height={1080} loading="lazy" decoding="async" />
        </picture>

        <h2 id={`${id}-titulo`} className={styles.letrero}>
          <span data-letrero="">{letrero}</span>
        </h2>

        <ul className={styles.fila}>
          {items.map(({ product, color }, i) => {
            const label = `${product.name}, ${color.name}`;
            const cutout = color.cutout!;
            const casa = color.images[0] === cutout.back ? "back" : "front";
            return (
              <li key={`${product.id}-${color.id}`} className={styles.pieza} data-activa={i === alFrente ? "" : undefined} data-entra="" data-testid="product-card">
                <div className={styles.prenda}>
                  <Giro
                    ref={(h) => {
                      giros.current[i] = h;
                    }}
                    front={cutout.front}
                    back={cutout.back}
                    alt={getMedia(color.images[0])?.alt ?? label}
                    label={label}
                    sizes={SIZES}
                    initial={casa}
                    phase={i * 1.5}
                    hover
                    demo
                    onUse={() => setUsada(true)}
                  />
                </div>
                <div className={styles.datos}>
                  <h3 className={styles.nombre}>
                    <Link href={productHref(product.slug, color.id)}>{product.name}</Link>
                  </h3>
                  <p className={styles.color}>{color.name}</p>
                  <p className={styles.precio} data-pronto={apartar ? "" : undefined} data-testid="card-price">
                    {apartar ? "Próximamente" : <Price product={product} allowReference={allowReference} showReference={false} />}
                  </p>
                </div>
                <QuickSizes className={styles.tallas} product={product} color={color} source={() => giros.current[i]?.visible() ?? null} />
              </li>
            );
          })}
        </ul>

        {/* Celular: las cuatro, chiquitas. Tocas una y se pone al frente. */}
        <div className={styles.riel} role="group" aria-label={`Prendas del ${letrero}`}>
          {items.map(({ product, color }, i) => (
            <button key={`${product.id}-${color.id}`} type="button" className={styles.mini} aria-pressed={i === activa} aria-label={`${product.name}, ${color.name}`} onClick={() => elegir(i)}>
              <Recorte id={color.images[0] === color.cutout!.back ? color.cutout!.back : color.cutout!.front} sizes="96px" className={styles.miniFoto} />
            </button>
          ))}
        </div>

        <p className={styles.ayuda} data-usada={usada ? "" : undefined}>
          <svg viewBox="0 0 44 22" width="44" height="22" fill="none" aria-hidden="true" focusable="false">
            <path d="M31 17.6C38 16.4 42 14 42 11C42 6 33 2.5 22 2.5C11 2.5 2 6 2 11C2 14.6 8 17.6 16 18.6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M12.4 15L16.4 18.7L12 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {ayuda}
        </p>
      </div>
    </section>
  );
}
