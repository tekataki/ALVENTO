"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { useStore } from "@/components/store/StoreProvider";
import { BagIcon, WhatsAppIcon } from "@/components/ui/icons";
import { headerLinks } from "@/data/navigation";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { CART_PULSE } from "@/lib/fly-to-cart";
import { gsap, prefersReducedMotion, useGSAP } from "@/lib/motion";
import styles from "./Header.module.css";

/**
 * Al bajar más de COLLAPSE_AT px la barra de anuncios se recoge y el encabezado sube;
 * vuelve al regresar por encima de EXPAND_AT (histéresis: no parpadea en el umbral).
 * El estado vive en <html data-scrolled> para que cualquier pieza fija lo siga con CSS.
 */
const COLLAPSE_AT = 80;
const EXPAND_AT = 48;

/** id del diálogo del menú (aria-controls de la hamburguesa). */
export const MENU_ID = "story-menu";

/** Saludo de los accesos directos a WhatsApp (barra de anuncios, encabezado y menú). */
export const WHATSAPP_GREETING = "Hola, ALVENTO 👋 Tengo una duda.";

/** Enlace de WhatsApp con saludo; null si el canal no está confirmado. */
export function useWhatsAppHref(message: string = WHATSAPP_GREETING): string | null {
  const { catalog } = useStore();
  const { phone, status } = catalog.settings.whatsapp;
  return status === "confirmed" ? whatsappLink(phone, message) : null;
}

/** Botón del carrito del encabezado: recibe el foco al cerrar paneles abiertos desde avisos o el menú. */
export function headerCartButton(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-site-header] [data-cart-target]");
}

/** Hamburguesa del encabezado: recibe el foco cuando el menú se cierra sin otro destino. */
export function menuToggleButton(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-site-header] [aria-controls="${MENU_ID}"]`);
}

/**
 * Hamburguesa de tres trazos (decorativa). En hover los trazos se desplazan como
 * ráfagas; se vuelve X con `aria-expanded="true"` en su botón o `[data-glyph-x]` en
 * un ancestro (lo usa el botón de cerrar del menú).
 */
export function MenuGlyph() {
  return (
    <span className={styles.glyph} aria-hidden="true">
      <span />
      <span />
      <span />
    </span>
  );
}

interface Badge {
  value: number;
  /** Número saliente mientras rueda el contador. */
  prev: number | null;
  up: boolean;
  key: number;
}

/**
 * Encabezado: a la izquierda el menú y los cuatro lugares a los que la gente va, la estrella al
 * centro, y a la derecha WhatsApp y el carrito. No tiene fondo propio: lo que pasa por abajo se
 * pierde en la noche. La estrella gira conforme bajas la página.
 */
export function Header() {
  const { cart, hydrated, openPanel, panel } = useStore();
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const bagRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLSpanElement>(null);
  const liveRef = useRef(false);
  const starRef = useRef<HTMLSpanElement>(null);
  const [badge, setBadge] = useState<Badge>({ value: 0, prev: null, up: true, key: 0 });
  const units = hydrated ? cart.units : 0;
  const waHref = useWhatsAppHref();
  const menuOpen = panel === "menu";

  // Scroll (sistema externo: la ventana). Un solo listener con rAF decide html[data-scrolled]:
  // la barra de anuncios se recoge y el encabezado sube (solo transform).
  useEffect(() => {
    const html = document.documentElement;
    let collapsed = html.hasAttribute("data-scrolled");
    let first = true;
    let frame = 0;
    let instant = 0;

    const measure = () => {
      frame = 0;
      const y = window.scrollY;
      const next = collapsed ? y > EXPAND_AT : y > COLLAPSE_AT;
      if (next !== collapsed) {
        collapsed = next;
        // Si la página carga ya desplazada (ancla, recarga), se recoge sin animar.
        if (first) {
          html.setAttribute("data-chrome-instant", "");
          instant = window.requestAnimationFrame(() => {
            instant = window.requestAnimationFrame(() => html.removeAttribute("data-chrome-instant"));
          });
        }
        if (next) html.setAttribute("data-scrolled", "");
        else html.removeAttribute("data-scrolled");
      }
      first = false;
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.cancelAnimationFrame(instant);
      html.removeAttribute("data-chrome-instant");
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);

  // Al desmontar el encabezado no queda el estado colgado en <html>.
  useEffect(
    () => () => {
      document.documentElement.removeAttribute("data-scrolled");
      document.documentElement.removeAttribute("data-chrome-instant");
    },
    [],
  );

  // La estrella da vuelta con la página, media vuelta por pantalla. Cuando la página para, termina
  // la que lleva: nunca se queda de canto (se veía como una rayita) ni al revés.
  useEffect(() => {
    const star = starRef.current;
    if (!star || prefersReducedMotion()) return;
    const turn = gsap.quickTo(star, "rotationY", { duration: 1.1, ease: "power3.out" });
    let angle = 0;
    let lastY = window.scrollY;
    let rest = 0;
    const onScroll = () => {
      const screens = gsap.utils.clamp(-1, 1, (window.scrollY - lastY) / Math.max(1, window.innerHeight));
      lastY = window.scrollY;
      if (!screens) return;
      angle += screens * 180;
      turn(angle);
      window.clearTimeout(rest);
      // De preferencia sigue para donde iba.
      rest = window.setTimeout(() => {
        angle = Math.round(angle / 360 + Math.sign(screens) * 0.3) * 360;
        turn(angle);
      }, 140);
    };
    const onOver = () => {
      angle = (Math.round(angle / 360) + 1) * 360;
      turn(angle);
    };
    const link = star.parentElement;
    window.addEventListener("scroll", onScroll, { passive: true });
    link?.addEventListener("pointerenter", onOver);
    return () => {
      window.removeEventListener("scroll", onScroll);
      link?.removeEventListener("pointerenter", onOver);
      window.clearTimeout(rest);
      gsap.killTweensOf(star);
    };
  }, []);

  // Contador que rueda. La primera lectura (al hidratar) no anima; si una prenda va
  // volando al carrito (lib/fly-to-cart), el número cambia cuando aterriza.
  useEffect(() => {
    if (!hydrated) return;
    const animate = liveRef.current;
    liveRef.current = true;
    const apply = () =>
      setBadge((b) =>
        b.value === units ? b : { value: units, prev: animate ? b.value : null, up: units > b.value, key: b.key + 1 },
      );
    let done = false;
    const land = () => {
      if (done) return;
      done = true;
      apply();
    };
    const flying = animate && document.querySelector(".fly-ghost") !== null;
    if (!flying) {
      // Microtarea: se aplica antes del siguiente cuadro (y también en pestañas en segundo plano).
      queueMicrotask(land);
      return () => {
        done = true;
      };
    }
    window.addEventListener(CART_PULSE, land);
    const timer = window.setTimeout(land, 1400);
    return () => {
      window.removeEventListener(CART_PULSE, land);
      window.clearTimeout(timer);
    };
  }, [units, hydrated]);

  // Rebote del icono (y un anillo que se expande) cuando algo llega al carrito.
  const { contextSafe } = useGSAP({ scope: headerRef });
  useEffect(() => {
    const onPulse = contextSafe(() => {
      const bag = bagRef.current;
      const ring = ringRef.current;
      if (!bag || prefersReducedMotion()) return;
      gsap.killTweensOf(ring ? [bag, ring] : bag);
      gsap
        .timeline()
        .fromTo(bag, { y: 0, scale: 1, rotation: 0 }, { y: -5, scale: 1.18, rotation: -9, duration: 0.16, ease: "power2.out" })
        .to(bag, { y: 0, scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1, 0.38)" });
      if (ring) gsap.fromTo(ring, { scale: 0.55, opacity: 0.6 }, { scale: 1.85, opacity: 0, duration: 0.75, ease: "power2.out" });
    });
    window.addEventListener(CART_PULSE, onPulse);
    return () => window.removeEventListener(CART_PULSE, onPulse);
  }, [contextSafe]);

  const piezas = `${units} ${units === 1 ? "pieza" : "piezas"}`;
  const dir = badge.up ? "up" : "down";

  return (
    <header
      ref={headerRef}
      className={styles.header}
      data-site-header
      data-measured={hydrated ? "" : undefined}
    >
      <div className={styles.inner}>
        <div className={styles.start}>
          <button
            type="button"
            className={styles.menuBtn}
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            aria-expanded={menuOpen}
            aria-controls={MENU_ID}
            data-testid="menu-toggle"
            onClick={(e) => openPanel("menu", e.currentTarget)}
          >
            <MenuGlyph />
          </button>
          <nav className={styles.nav} aria-label="Principal">
            <ul>
              {headerLinks.map((link) => (
                <li key={link.id}>
                  <Link href={link.href} className={styles.navLink}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <Link href="/" className={styles.logo} aria-label="ALVENTO, inicio">
          <span ref={starRef} className={styles.star}>
            <Emblema />
          </span>
        </Link>

        <div className={styles.end}>
          {waHref ? (
            <a
              className={styles.iconLink}
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp de ALVENTO (se abre en otra pestaña)"
              data-testid="header-whatsapp"
            >
              <span className={styles.lift}>
                <WhatsAppIcon size={21} />
              </span>
            </a>
          ) : null}

          <button
            type="button"
            className={styles.cartBtn}
            aria-haspopup="dialog"
            aria-expanded={panel === "cart"}
            aria-label={`Carrito ${piezas}`}
            data-testid="header-cart"
            data-cart-target
            onClick={(e) => openPanel("cart", e.currentTarget)}
          >
            <span className={styles.lift}>
              <span ref={bagRef} className={styles.bag}>
                <BagIcon />
              </span>
              <span ref={ringRef} className={styles.ring} aria-hidden="true" />
            </span>
            <span className={styles.cartLabel} aria-hidden="true">
              Carrito
            </span>{" "}
            <span className={styles.badge} data-empty={badge.value === 0 ? "" : undefined} aria-hidden="true">
              {badge.prev !== null ? (
                <span
                  key={`o${badge.key}`}
                  className={styles.digit}
                  data-out={dir}
                  onAnimationEnd={() => setBadge((b) => (b.prev === null ? b : { ...b, prev: null }))}
                >
                  {badge.prev}
                </span>
              ) : null}
              <span key={`i${badge.key}`} className={styles.digit} data-in={badge.prev !== null ? dir : undefined}>
                {badge.value}
              </span>
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
