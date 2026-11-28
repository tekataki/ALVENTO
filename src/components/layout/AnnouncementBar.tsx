"use client";

import Link from "next/link";
import { useRef, type ReactNode } from "react";
import { ArrowIcon, HoodieIcon, SparkleIcon, WhatsAppIcon } from "@/components/ui/icons";
import { announcements } from "@/data/story";
import { gsap, MOTION_OK, REDUCED_MOTION, useGSAP } from "@/lib/motion";
import { useWhatsAppHref } from "./Header";
import styles from "./AnnouncementBar.module.css";

/** Velocidad de la cinta (px/s): lenta, se lee sin perseguirla. */
const SPEED = 36;
/** Con movimiento reducido los mensajes rotan con un fundido. */
const ROTATE_MS = 5200;
/** Ancho del desvanecido de los bordes (máscara de .viewport). */
const EDGE = 24;

const ICONS: Record<string, (props: { size?: number; className?: string }) => ReactNode> = {
  promo: SparkleIcon,
  whatsapp: WhatsAppIcon,
  drop: HoodieIcon,
};

interface Item {
  id: string;
  text: string;
  cta: string;
  href: string;
  external: boolean;
}

/**
 * Barra de anuncios (negra, arriba del encabezado). Cinta continua y lenta que se
 * detiene suave al pasar el puntero o al enfocar un enlace; con movimiento reducido,
 * un mensaje a la vez con fundido. Al bajar > 80 px se recoge (html[data-scrolled]).
 * La copia de la cinta es aria-hidden e inert: los lectores oyen cada mensaje una vez.
 */
export function AnnouncementBar() {
  const rootRef = useRef<HTMLElement>(null);
  const waHref = useWhatsAppHref();

  const items: Item[] = announcements.flatMap((a): Item[] => {
    if (a.href !== "whatsapp") return [{ id: a.id, text: a.text, cta: a.cta, href: a.href, external: false }];
    return waHref ? [{ id: a.id, text: a.text, cta: a.cta, href: waHref, external: true }] : [];
  });

  useGSAP(
    () => {
      const root = rootRef.current;
      const track = root?.querySelector<HTMLElement>("[data-track]");
      const group = root?.querySelector<HTMLElement>("[data-group]");
      const viewport = track?.parentElement;
      if (!root || !track || !group || !viewport) return;
      const html = document.documentElement;

      // Motivos para detener la cinta: puntero encima, foco dentro, recogida o intro en curso.
      const holds = new Set<string>();
      let sync: (instant?: boolean) => void = () => {};
      // Con la cinta en marcha, trae a la vista el enlace enfocado con el teclado.
      let reveal: (link: HTMLElement) => void = () => {};
      let pressTimer = 0;
      const hold = (reason: string, on: boolean) => {
        const had = holds.has(reason);
        if (on) holds.add(reason);
        else holds.delete(reason);
        if (had !== on) sync(reason === "hidden");
      };

      const onEnter = (e: PointerEvent) => hold("pointer", e.pointerType === "mouse");
      const onLeave = () => hold("pointer", false);
      // Al tocarla (táctil) se detiene y retoma un momento después de soltar.
      const onDown = (e: PointerEvent) => {
        if (e.pointerType === "mouse") return;
        window.clearTimeout(pressTimer);
        hold("press", true);
      };
      const onUp = (e: PointerEvent) => {
        if (e.pointerType === "mouse") return;
        window.clearTimeout(pressTimer);
        pressTimer = window.setTimeout(() => hold("press", false), 1200);
      };
      // Solo el foco de teclado mueve la cinta: un clic no debe deslizar el enlace bajo el puntero.
      const byKeyboard = (el: HTMLElement) => {
        try {
          return el.matches(":focus-visible");
        } catch {
          return false;
        }
      };
      const onFocusIn = (e: FocusEvent) => {
        hold("focus", true);
        if (e.target instanceof HTMLElement && byKeyboard(e.target)) reveal(e.target);
      };
      const onFocusOut = (e: FocusEvent) => {
        if (!root.contains(e.relatedTarget as Node | null)) hold("focus", false);
      };
      const readHtml = () => {
        const intro = html.getAttribute("data-intro");
        hold("hidden", html.hasAttribute("data-scrolled") || intro === "play" || intro === "reduced");
      };

      root.addEventListener("pointerenter", onEnter);
      root.addEventListener("pointerleave", onLeave);
      root.addEventListener("pointerdown", onDown);
      root.addEventListener("pointerup", onUp);
      root.addEventListener("pointercancel", onUp);
      root.addEventListener("focusin", onFocusIn);
      root.addEventListener("focusout", onFocusOut);
      const watcher = new MutationObserver(readHtml);
      watcher.observe(html, { attributes: true, attributeFilter: ["data-scrolled", "data-intro"] });
      readHtml();

      const mm = gsap.matchMedia();

      // Cinta: la pista lleva dos copias idénticas; recorrer el 50 % cierra el ciclo sin salto.
      mm.add(MOTION_OK, () => {
        let tween: gsap.core.Tween | null = null;
        let travel: gsap.core.Tween | null = null;
        let width = 0;
        // Cinta en marcha: la ventana pasa a overflow: clip (CSS) y el navegador ya no la desplaza al enfocar.
        root.setAttribute("data-live", "");
        const build = () => {
          const next = group.getBoundingClientRect().width;
          if (!next || Math.abs(next - width) < 1) return;
          width = next;
          const progress = tween?.progress() ?? 0;
          tween?.kill();
          tween = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration: width / SPEED, ease: "none", repeat: -1 });
          tween.progress(progress);
          if (holds.size) tween.timeScale(0);
        };
        sync = (instant = false) => {
          if (!tween) return;
          if (!holds.size) travel?.kill();
          gsap.to(tween, {
            timeScale: holds.size ? 0 : 1,
            duration: instant ? 0.2 : 0.8,
            ease: "power2.out",
            overwrite: true,
          });
        };
        reveal = (link) => {
          viewport.scrollLeft = 0; // navegadores sin overflow: clip
          const loop = tween;
          if (!loop || !width) return;
          const start = link.getBoundingClientRect().left - track.getBoundingClientRect().left;
          const from = loop.progress();
          const onScreen = start - from * width;
          if (onScreen >= 0 && onScreen + link.offsetWidth <= viewport.clientWidth) return;
          // Se detiene ya y se desliza (por el camino corto: las dos copias son idénticas)
          // hasta dejar el enlace al inicio de la barra.
          gsap.killTweensOf(loop);
          loop.timeScale(0);
          travel?.kill();
          let to = Math.min(Math.max(start - EDGE, 0), width - 1) / width;
          if (to - from > 0.5) to -= 1;
          else if (from - to > 0.5) to += 1;
          const state = { p: from };
          travel = gsap.to(state, {
            p: to,
            duration: 0.6,
            ease: "power3.out",
            onUpdate: () => {
              loop.progress(((state.p % 1) + 1) % 1);
            },
          });
        };
        build();
        const resize = new ResizeObserver(build);
        resize.observe(group);
        return () => {
          resize.disconnect();
          travel?.kill();
          tween?.kill();
          sync = () => {};
          reveal = () => {};
          root.removeAttribute("data-live");
          gsap.set(track, { clearProps: "transform" });
        };
      });

      // Movimiento reducido: un mensaje a la vez (el CSS los apila), fundido cada ~5 s.
      mm.add(REDUCED_MOTION, () => {
        const slides = Array.from(group.querySelectorAll<HTMLElement>("[data-slide]"));
        if (slides.length < 2) return;
        let index = 0;
        const timer = window.setInterval(() => {
          if (holds.size) return;
          slides[index]?.removeAttribute("data-current");
          index = (index + 1) % slides.length;
          slides[index]?.setAttribute("data-current", "");
        }, ROTATE_MS);
        return () => {
          window.clearInterval(timer);
          slides.forEach((s, i) => (i === 0 ? s.setAttribute("data-current", "") : s.removeAttribute("data-current")));
        };
      });

      return () => {
        window.clearTimeout(pressTimer);
        watcher.disconnect();
        root.removeEventListener("pointerenter", onEnter);
        root.removeEventListener("pointerleave", onLeave);
        root.removeEventListener("pointerdown", onDown);
        root.removeEventListener("pointerup", onUp);
        root.removeEventListener("pointercancel", onUp);
        root.removeEventListener("focusin", onFocusIn);
        root.removeEventListener("focusout", onFocusOut);
      };
    },
    // revertOnUpdate: si cambian los mensajes, se limpia todo antes de volver a armar la cinta.
    { scope: rootRef, dependencies: [items.length], revertOnUpdate: true },
  );

  if (!items.length) return null;

  const renderItems = (copy: boolean) =>
    items.map((item, i) => {
      const Icon = ICONS[item.id] ?? SparkleIcon;
      const content = (
        <>
          <Icon size={14} className={styles.icon} />
          <span className={styles.text}>{item.text}</span>
          <span className={styles.cta}>
            {item.cta}
            <ArrowIcon size={13} className={styles.arrow} />
          </span>
          {item.external ? <span className="sr-only"> (se abre en otra pestaña)</span> : null}
        </>
      );
      return (
        <li key={item.id} className={styles.item} data-slide={copy ? undefined : ""} data-current={!copy && i === 0 ? "" : undefined}>
          {item.external ? (
            <a className={styles.link} href={item.href} target="_blank" rel="noopener noreferrer" tabIndex={copy ? -1 : undefined}>
              {content}
            </a>
          ) : (
            <Link className={styles.link} href={item.href} tabIndex={copy ? -1 : undefined} prefetch={copy ? false : undefined}>
              {content}
            </Link>
          )}
        </li>
      );
    });

  return (
    <aside ref={rootRef} className={styles.bar} aria-label="Anuncios" data-testid="announcement-bar">
      <div className={styles.viewport}>
        <div className={styles.track} data-track>
          <ul className={styles.group} data-group>
            {renderItems(false)}
          </ul>
          <ul className={styles.group} data-copy aria-hidden="true" inert>
            {renderItems(true)}
          </ul>
        </div>
      </div>
    </aside>
  );
}
