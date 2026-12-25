"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ProductCard } from "@/components/catalog/ProductCard";
import { Escenario } from "@/components/garment/Escenario";
import type { GarmentHandle } from "@/components/garment/Garment";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon } from "@/components/ui/icons";
import { checkPurchasable, colorOf, dropOf, publishedProducts, variantsOfColor } from "@/lib/catalog/queries";
import type { Product, ProductColor } from "@/lib/catalog/types";
import { flyToCart } from "@/lib/fly-to-cart";
import { getMedia } from "@/lib/media";
import { productHref } from "@/lib/routes";
import { BASE_PATH } from "@/lib/site";
import { BuyBox } from "./BuyBox";
import { Price } from "./Price";
import { QuickSizes } from "./QuickSizes";
import styles from "./ProductView.module.css";

/** Fotos con modelo y detalle: el frente y la espalda ya los enseña la prenda que gira. */
const photosOf = (color: ProductColor) => color.images.filter((id) => getMedia(id) && (!color.cutout || !/-(frente|espalda)$/.test(id) || /modelo|look/.test(id)));

/**
 * Ficha de una prenda. Compu: la prenda girando y sus fotos a la izquierda, la compra fija a
 * la derecha. Celular: las imágenes se pasan con el dedo y, al bajar, las tallas siguen a la
 * mano en una barra que compra de un toque.
 */
export function ProductView({ product, initialColorId }: { product: Product; initialColorId: string }) {
  const { catalog, allowReference } = useStore();
  const [colorId, setColorId] = useState(initialColorId);
  const stageRef = useRef<GarmentHandle>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [slide, setSlide] = useState(0);
  const [bar, setBar] = useState(false);

  const color = colorOf(product, colorId);
  const drop = dropOf(catalog, product);
  const category = catalog.categories.find((c) => c.id === product.category);
  const { shipping, returns } = catalog.settings;
  const photos = photosOf(color);
  const slides = (color.cutout ? 1 : 0) + photos.length;
  const sample = variantsOfColor(product, color.id)[0];
  const sellable = Boolean(sample && (checkPurchasable(catalog, product, sample, allowReference).ok || drop?.status === "live"));

  // Primero la otra mitad del fit en el mismo color; luego lo demás.
  const related = publishedProducts(catalog)
    .flatMap((p) => p.colors.map((c) => ({ product: p, color: c })))
    .filter((x) => !(x.product.id === product.id && x.color.id === color.id))
    .map((x) => ({ ...x, score: (x.product.dropId === product.dropId ? 4 : 0) + (x.color.id === color.id ? 2 : 0) + (x.product.id !== product.id ? 1 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);

  const onColorChange = (next: string) => {
    setColorId(next);
    setSlide(0);
    railRef.current?.scrollTo({ left: 0 });
    // URL compartible del color elegido, sin recargar.
    try {
      window.history.replaceState(window.history.state, "", `${BASE_PATH}${productHref(product.slug, next)}`);
    } catch {
      /* sin History API: la ficha sigue funcionando */
    }
  };

  const source = () => stageRef.current?.visible() ?? railRef.current?.querySelector("img") ?? null;

  // Celular: qué imagen se está viendo (puntitos) y si la compra ya quedó arriba (barra).
  useEffect(() => {
    const rail = railRef.current;
    const box = boxRef.current;
    if (!rail || !box) return;
    const mobile = window.matchMedia("(max-width: 899px)");
    let frame = 0;
    const measure = () => {
      frame = 0;
      setSlide(Math.round(rail.scrollLeft / Math.max(1, rail.clientWidth * 0.9)));
      const stop = document.querySelector("[data-buy-bar-stop], footer")?.getBoundingClientRect().top ?? Infinity;
      setBar(mobile.matches && box.getBoundingClientRect().bottom < 40 && stop > window.innerHeight * 0.9);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    rail.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      rail.removeEventListener("scroll", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <div className={styles.page}>
      <nav aria-label="Ruta" className={`container ${styles.crumbs}`}>
        <Link href="/tienda/">Tienda</Link>
        {category ? (
          <>
            <span aria-hidden="true">/</span>
            <Link href={`/tienda/?categoria=${category.id}`}>{category.label}</Link>
          </>
        ) : null}
      </nav>

      <div className={`container ${styles.layout}`}>
        <div className={styles.media}>
          <div ref={railRef} className={styles.rail} key={color.id} tabIndex={-1}>
            {color.cutout ? (
              <Escenario
                ref={stageRef}
                className={styles.stage}
                front={color.cutout.front}
                back={color.cutout.back}
                home={color.images[0] === color.cutout.back ? "back" : "front"}
                alt={getMedia(color.images[0])?.alt ?? `${product.name}, ${color.name}`}
                label={`${product.name}, ${color.name}`}
                sizes="(max-width: 899px) 90vw, 56vw"
                wall={drop?.code.match(/\d+/)?.[0]}
                priority
              />
            ) : null}
            {photos.map((id, i) => (
              <Photo
                key={id}
                id={id}
                sizes="(max-width: 899px) 90vw, 28vw"
                priority={!color.cutout && i === 0}
                className={styles.photo}
                imgClassName={styles.img}
              />
            ))}
          </div>
          {slides > 1 ? (
            <div className={styles.dots} aria-hidden="true">
              {Array.from({ length: slides }, (_, i) => (
                <i key={i} data-on={i === Math.min(slide, slides - 1) ? "" : undefined} />
              ))}
            </div>
          ) : null}
        </div>

        {/* Región (no <aside>): aquí vive el <h1> de la ficha, no es contenido complementario. */}
        <section className={styles.info} aria-label="Comprar">
          <div ref={boxRef}>
            <BuyBox key={product.id} product={product} colorId={color.id} onColorChange={onColorChange} onAdded={() => void flyToCart(source())} />
          </div>

          <div className={styles.more}>
            <details open>
              <summary>
                Cómo es <span aria-hidden="true" />
              </summary>
              <div>
                <p>{product.description}</p>
                <ul>
                  {product.details.map((d) => (
                    <li key={d}>{d}</li>
                  ))}
                </ul>
              </div>
            </details>
            {product.care.length ? (
              <details>
                <summary>
                  Cómo se lava <span aria-hidden="true" />
                </summary>
                <div>
                  <ul>
                    {product.care.map((d) => (
                      <li key={d}>{d}</li>
                    ))}
                  </ul>
                </div>
              </details>
            ) : null}
            {sellable ? (
              <details>
                <summary>
                  Envío, pago y cambios <span aria-hidden="true" />
                </summary>
                <div>
                  <p>{shipping.summary}</p>
                  <p>En esta página no pagas nada: nos llega tu pedido por WhatsApp y ahí quedamos en la forma de pago.</p>
                  <p>{returns.summary}</p>
                </div>
              </details>
            ) : null}
          </div>
        </section>
      </div>

      {related.length ? (
        <section className={`container ${styles.related}`} aria-labelledby="related-title" data-buy-bar-stop>
          <div className={styles.relatedHead}>
            <h2 id="related-title" className="titulo">
              Combínala.
            </h2>
            <Link href="/tienda/" className="arrow-link">
              <span className="link-wind">Ver toda la tienda</span>
              <ArrowIcon className="btn__arrow" />
            </Link>
          </div>
          <ul className={styles.row}>
            {related.map(({ product: p, color: c }, i) => (
              <li key={`${p.id}-${c.id}`}>
                <ProductCard product={p} color={c} index={i} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {sellable ? (
        <div className={styles.bar} data-visible={bar ? "" : undefined} inert={!bar} data-testid="buy-bar">
          <p>
            <strong>{product.name}</strong>
            <span>
              <Price product={product} allowReference={allowReference} showReference={false} />, {color.name.toLowerCase()}
            </span>
          </p>
          <QuickSizes className={styles.barSizes} product={product} color={color} source={source} />
        </div>
      ) : null}
    </div>
  );
}
