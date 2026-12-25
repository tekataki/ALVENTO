"use client";

/**
 * Vuelo al carrito: una miniatura sale de la foto de la prenda y aterriza en el
 * icono del carrito del encabezado ([data-cart-target]). Al aterrizar emite
 * CART_PULSE para que el icono rebote. Con movimiento reducido solo emite el pulso.
 *
 * Uso (después de un addToCart exitoso):
 *   flyToCart(imagenOContenedor);
 *
 * Dentro de un <dialog> modal la miniatura vive en el propio diálogo (la capa superior
 * taparía cualquier cosa agregada a <body>); se detecta solo o se pasa `host`.
 * Si se agrega sin foto (p. ej. desde el carrito), llama pulseCart().
 */
import { gsap, prefersReducedMotion } from "./motion";

export const CART_PULSE = "alvento:cart-pulse";

export function pulseCart(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CART_PULSE));
}

function visibleCartTarget(): HTMLElement | null {
  const targets = Array.from(document.querySelectorAll<HTMLElement>("[data-cart-target], [data-testid='header-cart']"));
  return (
    targets.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
    }) ?? null
  );
}

/** Diálogo modal abierto que contiene la foto de origen (o el último abierto). */
function modalHost(source: Element): HTMLElement | null {
  const inside = source.closest("dialog[open]");
  if (inside instanceof HTMLElement) return inside;
  const open = Array.from(document.querySelectorAll<HTMLDialogElement>("dialog[open]"));
  return open.at(-1) ?? null;
}

export function flyToCart(source: Element | null | undefined, options?: { host?: HTMLElement | null }): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const target = visibleCartTarget();
  if (!source || !target || prefersReducedMotion()) {
    pulseCart();
    return Promise.resolve();
  }

  const from = source.getBoundingClientRect();
  const to = target.getBoundingClientRect();
  if (from.width === 0 || from.height === 0) {
    pulseCart();
    return Promise.resolve();
  }

  const img = source instanceof HTMLImageElement ? source : source.querySelector("img");
  const cutout = img?.hasAttribute("data-cutout") ?? false;
  const size = cutout ? Math.max(90, Math.min(from.width, from.height, 260)) : Math.max(56, Math.min(from.width, from.height, 150));
  const height = cutout ? size : size * 1.25;
  const ghost = document.createElement("div");
  ghost.className = "fly-ghost";
  if (cutout) ghost.dataset.cutout = "";
  ghost.setAttribute("aria-hidden", "true");
  ghost.style.width = `${size}px`;
  ghost.style.height = `${height}px`;
  if (img && (img.currentSrc || img.src)) ghost.style.backgroundImage = `url("${img.currentSrc || img.src}")`;
  const host = options?.host ?? modalHost(source) ?? document.body;
  host.appendChild(ghost);

  const startX = from.left + from.width / 2 - size / 2;
  const startY = from.top + from.height / 2 - height / 2;
  const endX = to.left + to.width / 2 - size / 2;
  const endY = to.top + to.height / 2 - height / 2;

  return new Promise((resolve) => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      ghost.remove();
      pulseCart();
      resolve();
    };
    // x y y con curvas distintas dibujan un arco (la ráfaga lleva la prenda).
    const tl = gsap.timeline({ onComplete: finish });
    tl.set(ghost, { x: startX, y: startY, scale: 0.9, opacity: 0 })
      .to(ghost, { opacity: 1, scale: 1, duration: 0.16, ease: "power2.out" })
      .to(ghost, { x: endX, duration: 0.78, ease: "power2.inOut" }, 0.1)
      .to(ghost, { y: endY, duration: 0.78, ease: "back.in(1.6)" }, 0.1)
      .to(ghost, { scale: cutout ? 0.1 : 0.16, borderRadius: cutout ? 0 : "50%", rotation: cutout ? 26 : 12, duration: 0.78, ease: "power3.in" }, 0.1)
      .to(ghost, { opacity: 0, duration: 0.14, ease: "none" }, 0.76);
    // Red de seguridad: sin cuadros (pestaña oculta) el pulso llega igual.
    window.setTimeout(() => {
      tl.kill();
      finish();
    }, 1400);
  });
}
