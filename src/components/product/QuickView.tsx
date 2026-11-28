"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useStore, type QuickViewTarget } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { ArrowIcon, CloseIcon, CubeIcon, LayersIcon, SnowIcon, SunIcon } from "@/components/ui/icons";
import { colorOf, productById } from "@/lib/catalog/queries";
import { flyToCart } from "@/lib/fly-to-cart";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import { ProductGallery } from "./ProductGallery";
import { VariantPicker } from "./VariantPicker";
import styles from "./QuickView.module.css";

/** Foto con la que se abrió la vista rápida (la tarjeta marca sus fotos con data-media-id). */
function startImageOf(target: QuickViewTarget | null): string | null {
  const source = target?.sourceImage;
  if (!source) return null;
  const img = source instanceof HTMLImageElement ? source : source.querySelector("img");
  return img?.getAttribute("data-media-id") ?? null;
}

/**
 * Vista rápida desde el catálogo. La foto viaja desde la miniatura hasta el panel
 * (FLIP con un clon dentro del <dialog> para no recortarla) y la galería empieza en
 * esa misma foto; con movimiento reducido solo aparece. Al agregar, la miniatura vuela
 * al carrito por encima del velo. Siempre ofrece la ficha completa.
 */
export function QuickView() {
  const { panel, closePanel, quickView, catalog } = useStore();
  const open = panel === "quickview" && quickView !== null;
  const product = quickView ? productById(catalog, quickView.productId) : null;
  const [colorId, setColorId] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  /** Apertura que ya hizo el vuelo tarjeta → panel (volver de la guía no lo repite). */
  const flown = useRef<QuickViewTarget | null>(null);
  const activeColor = product ? colorOf(product, colorId ?? quickView?.colorId) : null;

  // Cada apertura desde una tarjeta (openQuickView crea un objeto nuevo, aunque sea la
  // misma) empieza limpia: color y foto de esa tarjeta, sin talla ni avisos de la anterior.
  // Volver desde la guía de tallas conserva el mismo objeto, y con él lo elegido.
  const [seen, setSeen] = useState<QuickViewTarget | null>(null);
  const [session, setSession] = useState(0);
  if (quickView !== seen) {
    setSeen(quickView);
    if (quickView) {
      setSession((s) => s + 1);
      setColorId(null);
      setChanged(false);
      setStart(startImageOf(quickView));
    }
  }

  const images = activeColor
    ? !changed && start && activeColor.images.includes(start)
      ? [start, ...activeColor.images.filter((id) => id !== start)]
      : activeColor.images
    : [];

  useEffect(() => {
    if (!open || !quickView?.sourceImage || prefersReducedMotion()) return;
    if (flown.current === quickView) return;
    const sourceEl = quickView.sourceImage instanceof HTMLImageElement ? quickView.sourceImage : quickView.sourceImage.querySelector("img");
    const dialog = rootRef.current?.closest("dialog");
    const main = rootRef.current?.querySelector<HTMLImageElement>("[data-gallery-main]");
    if (!(sourceEl instanceof HTMLImageElement) || !dialog || !main) return;

    const from = sourceEl.getBoundingClientRect();
    if (!from.width || !from.height || !main.getBoundingClientRect().width) return;

    const radius = getComputedStyle(main.closest("figure") ?? main).borderRadius || "16px";
    const clone = document.createElement("img");
    clone.src = sourceEl.currentSrc || sourceEl.src;
    clone.alt = "";
    clone.setAttribute("aria-hidden", "true");
    Object.assign(clone.style, {
      position: "fixed",
      left: "0px",
      top: "0px",
      maxWidth: "none",
      objectFit: "cover",
      objectPosition: getComputedStyle(main).objectPosition,
      zIndex: "5",
      pointerEvents: "none",
      borderRadius: radius,
      willChange: "transform",
    });
    // El panel entra animado (sube desde abajo en móvil, se escala en escritorio): el clon
    // persigue en cada cuadro la posición viva de la foto, no una medida tomada antes de que
    // el panel se moviera (en móvil esa medida caía fuera de la pantalla). Ancho y alto con
    // object-fit: cover, sin escalar: la foto no se deforma aunque cambie la proporción.
    const place = (p: number) => {
      const to = p > 0 ? main.getBoundingClientRect() : from;
      const x = from.left + (to.left - from.left) * p;
      const y = from.top + (to.top - from.top) * p;
      clone.style.width = `${from.width + (to.width - from.width) * p}px`;
      clone.style.height = `${from.height + (to.height - from.height) * p}px`;
      clone.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    };
    place(0);
    dialog.appendChild(clone);
    gsap.set(main, { opacity: 0 });
    flown.current = quickView;
    const flight = { p: 0 };
    const tween = gsap.to(flight, {
      p: 1,
      duration: 0.62,
      ease: "alvento-in-out",
      onUpdate: () => place(flight.p),
      onComplete: () => {
        gsap.set(main, { clearProps: "opacity" });
        clone.remove();
      },
    });
    return () => {
      // Vuelo interrumpido (p. ej. el doble montaje de desarrollo): la próxima apertura vuela.
      if (tween.progress() < 1) flown.current = null;
      tween.kill();
      clone.remove();
      gsap.set(main, { clearProps: "opacity" });
    };
  }, [open, quickView]);

  // Dentro del <dialog> la miniatura vuela por encima del velo hasta el carrito
  // (el diálogo es su anfitrión: lo agregado a <body> quedaría bajo la capa superior).
  const fly = (src: Element | null) => {
    const root = rootRef.current;
    void flyToCart(src ?? root?.querySelector("[data-gallery-active]") ?? null, { host: root?.closest("dialog") ?? null });
  };

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="quickview-title" placement="center" className={styles.panel} testId="quick-view">
      {product && activeColor ? (
        <div ref={rootRef} className={styles.grid}>
          <div className={styles.media}>
            <ProductGallery
              key={`${session}-${activeColor.id}-${changed ? "c" : start ?? "s"}`}
              images={images}
              productName={product.name}
              colorName={activeColor.name}
              variant="quick"
              animateIn={changed}
            />
          </div>
          <div className={styles.side}>
            <div className={styles.top}>
              <p className={`label ${styles.kicker}`}>Vista rápida</p>
              <button type="button" className={styles.close} aria-label="Cerrar vista rápida" onClick={() => closePanel()} data-autofocus>
                <CloseIcon />
              </button>
            </div>
            <div className={styles.scroll}>
              <VariantPicker
                key={session}
                product={product}
                colorId={activeColor.id}
                onColorChange={(c) => {
                  setColorId(c);
                  setChanged(true);
                }}
                compact
                headingLevel="h2"
                titleId="quickview-title"
                onFly={fly}
              >
                <p className={styles.materials}>
                  <span className={styles.matIcons} aria-hidden="true">
                    <SunIcon size={16} />
                    <SnowIcon size={16} />
                  </span>
                  80 % algodón
                  <span className={styles.matIcons} aria-hidden="true">
                    <CubeIcon size={16} />
                  </span>
                  20 % poliéster
                  <span className={styles.matIcons} aria-hidden="true">
                    <LayersIcon size={16} />
                  </span>
                  400 g/m²
                </p>
              </VariantPicker>
              <Link href={productHref(product.slug, activeColor.id)} className={`arrow-link ${styles.full}`} onClick={() => closePanel({ restoreFocus: false })}>
                <span className="link-wind">Ver ficha completa</span>
                <ArrowIcon className="btn__arrow" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <h2 id="quickview-title" className="sr-only">
          Vista rápida
        </h2>
      )}
    </Sheet>
  );
}
