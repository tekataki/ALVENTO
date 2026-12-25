"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { Emblema } from "@/components/brand/Emblema";
import { confirmedWhatsApp, formatWhatsAppDisplay } from "@/components/community/channels";
import { SocialLinks } from "@/components/community/SocialLinks";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { BagIcon, WhatsAppIcon } from "@/components/ui/icons";
import { menuLinks } from "@/data/navigation";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { MENU_ID, MenuGlyph, headerCartButton, menuToggleButton, useWhatsAppHref } from "./Header";
import styles from "./StoryMenu.module.css";

const trimSlash = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** Clics normales navegan y cierran; Ctrl/Cmd + clic (pestaña nueva) deja el menú abierto. */
const isPlainClick = (e: MouseEvent) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

/**
 * Menú (panel "menu"): los lugares de la tienda en letra grande, a pantalla completa. La foto
 * del enlace que estás viendo es la única luz. <dialog> nativo: Escape, foco atrapado y regreso
 * del foco a la hamburguesa (closePanel).
 */
export function StoryMenu() {
  const { panel, closePanel, openPanel, cart, hydrated, catalog } = useStore();
  const open = panel === "menu";
  const pathname = trimSlash(usePathname() ?? "/");
  const waHref = useWhatsAppHref();
  const phone = confirmedWhatsApp(catalog.settings);
  const units = hydrated ? cart.units : 0;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const openRef = useRef(open);
  // Empieza en la página donde estás; en la portada, en la tienda.
  const here = menuLinks.find((l) => !l.href.includes("#") && (pathname === trimSlash(l.href) || pathname.startsWith(`${trimSlash(l.href)}/`)))?.id ?? menuLinks[0]!.id;
  const [shot, setShot] = useState<{ active: string | null; prev: string | null }>({ active: here, prev: null });
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setShot({ active: here, prev: null });
  }

  useEffect(() => {
    openRef.current = open;
  });

  // Apertura y cierre (sistema externo: el <dialog> y GSAP).
  useEffect(() => {
    const dialog = dialogRef.current;
    const box = panelRef.current;
    const scrim = scrimRef.current;
    if (!dialog || !box || !scrim) return;

    tlRef.current?.kill();
    const reduced = prefersReducedMotion();
    // La noche baja como cortina, en celular y en compu.
    const hidden = "inset(0% 0% 100% 0%)";
    const shown = "inset(0% 0% 0% 0%)";
    const body = box.querySelector<HTMLElement>("[data-body]");
    const lines = Array.from(box.querySelectorAll<HTMLElement>("[data-line]"));
    const reveal = Array.from(box.querySelectorAll<HTMLElement>("[data-reveal]"));
    const frames: number[] = [];
    let safety = 0;

    if (open) {
      dialog.removeAttribute("data-closing");
      // A media salida el menú ya no es modal (ver la salida y openCart): showModal fallaría.
      if (dialog.open && !dialog.matches(":modal")) dialog.close();
      if (!dialog.open) dialog.showModal();
      // Si se reabre a media salida, el contenido vuelve a su estado de reposo.
      if (body) gsap.set(body, { clearProps: "opacity,transform" });
      closeRef.current?.focus({ preventScroll: true });
      // La hamburguesa se vuelve X un cuadro después de mostrarse (para que se vea el gesto).
      frames.push(window.requestAnimationFrame(() => frames.push(window.requestAnimationFrame(() => dialog.setAttribute("data-glyph-x", "")))));
      const tl = gsap.timeline({ onComplete: () => gsap.set(box, { clearProps: "clipPath" }) });
      if (reduced) {
        tl.fromTo([scrim, box], { opacity: 0 }, { opacity: 1, duration: 0.18, ease: "power1.out" });
      } else {
        tl.fromTo(scrim, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: "power2.out" }, 0)
          .fromTo(box, { clipPath: hidden }, { clipPath: shown, duration: 0.72, ease: "alvento-in-out" }, 0)
          .fromTo(box.querySelector("[data-star]"), { rotationY: -360 }, { rotationY: 0, duration: 1.4, ease: "alvento", clearProps: "transform" }, 0.1)
          .fromTo(lines, { yPercent: 118 }, { yPercent: 0, duration: 0.95, stagger: 0.055, ease: "alvento" }, 0.24)
          .fromTo(reveal, { y: 18, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.035, ease: "alvento" }, 0.34);
      }
      tlRef.current = tl;
    } else {
      // También si el navegador ya lo cerró solo: la próxima apertura vuelve a dibujar la X.
      dialog.removeAttribute("data-glyph-x");
      if (dialog.open) {
        // La salida ya no es modal: la página deja de estar inerte mientras el panel se va, así
        // el foco puede volver a la hamburguesa (closePanel) en cualquier navegador y los clics
        // pasan a la página (data-closing).
        if (dialog.matches(":modal")) {
          dialog.close();
          dialog.show();
        }
        dialog.setAttribute("data-closing", "");
        // Si nadie más tomó el foco (navegación, atrás/adelante; Safari no enfoca botones al
        // tocarlos), vuelve a la hamburguesa en vez de quedarse en el menú o en <body>.
        const active = document.activeElement;
        if (!active || active === document.body || dialog.contains(active)) menuToggleButton()?.focus({ preventScroll: true });

        const finish = () => {
          window.clearTimeout(safety);
          tl.kill();
          dialog.removeAttribute("data-closing");
          if (dialog.open) dialog.close();
          gsap.set([box, scrim, ...(body ? [body] : []), ...lines, ...reveal], { clearProps: "all" });
        };
        const tl = gsap.timeline({ onComplete: finish });
        // Red de seguridad: sin cuadros (pestaña oculta) GSAP no termina y el diálogo se quedaría abierto.
        safety = window.setTimeout(finish, 900);
        if (reduced) {
          tl.to([box, scrim], { opacity: 0, duration: 0.14, ease: "power1.in" });
        } else {
          if (body) tl.to(body, { opacity: 0, y: -10, duration: 0.18, ease: "power2.in" }, 0);
          tl.fromTo(box, { clipPath: shown }, { clipPath: hidden, duration: 0.44, ease: "power3.inOut", immediateRender: false }, 0.04)
            .to(scrim, { opacity: 0, duration: 0.32, ease: "power2.in" }, 0.12);
        }
        tlRef.current = tl;
      }
    }
    return () => {
      frames.forEach((id) => window.cancelAnimationFrame(id));
      window.clearTimeout(safety);
    };
  }, [open]);

  // Atrás/adelante con el menú abierto: se cierra (si el foco seguía en el menú, la salida lo
  // deja en la hamburguesa; Next 16 no mueve el foco al navegar).
  useEffect(() => {
    if (!open) return;
    const onPop = () => closePanel({ restoreFocus: false });
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, closePanel]);

  // Cierre seguro si el componente se desmonta con el panel abierto.
  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      tlRef.current?.kill();
      if (dialog?.open) dialog.close();
    };
  }, []);

  const navigate = (e: MouseEvent<HTMLAnchorElement>) => {
    if (isPlainClick(e)) closePanel({ restoreFocus: false });
  };

  // El carrito es otro <dialog> modal: al cerrarse devuelve el foco a lo que estaba enfocado
  // cuando se abrió. Con este menú modal el botón del encabezado es inerte, así que el menú
  // deja de ser modal (sigue a la vista durante su salida) y ese botón toma el foco antes.
  const openCart = () => {
    const dialog = dialogRef.current;
    const target = headerCartButton();
    if (dialog?.open) {
      dialog.close();
      dialog.show();
    }
    target?.focus({ preventScroll: true });
    openPanel("cart", target);
  };

  const show = (id: string) => setShot((s) => (s.active === id ? s : { active: id, prev: s.active }));

  return (
    <dialog
      ref={dialogRef}
      id={MENU_ID}
      className={styles.dialog}
      aria-labelledby="menu-title"
      data-testid="story-menu"
      onCancel={(e) => {
        e.preventDefault();
        closePanel();
      }}
      onClose={() => {
        // El navegador puede cerrarlo por su cuenta (Escape repetido): se sincroniza el estado.
        // Si ya está abierto otra vez (paso de modal a no modal), no fue un cierre real.
        if (openRef.current && !dialogRef.current?.open) closePanel();
      }}
    >
      <div ref={scrimRef} className={styles.scrim} onClick={() => closePanel()} aria-hidden="true" />

      <div ref={panelRef} className={styles.panel}>
        <div className={styles.visual} aria-hidden="true">
          {menuLinks.map((link) =>
            link.image ? (
              <div key={link.id} className={styles.shot} data-state={link.id === shot.active ? "active" : link.id === shot.prev ? "prev" : undefined}>
                {open || link.id === shot.active ? <Photo id={link.image} sizes="(min-width: 1024px) 62vw, 100vw" alt="" className={styles.shotPicture} imgClassName={styles.shotImg} /> : null}
              </div>
            ) : null,
          )}
        </div>

        <div className={styles.bar}>
          <button
            ref={closeRef}
            type="button"
            className={styles.close}
            aria-label="Cerrar menú"
            data-testid="menu-close"
            onClick={() => closePanel()}
          >
            <MenuGlyph />
          </button>

          <Link href="/" className={styles.logo} aria-label="ALVENTO, inicio" onClick={navigate}>
            <Emblema className={styles.star} data-star="" />
          </Link>

          <button
            type="button"
            className={styles.cart}
            aria-haspopup="dialog"
            aria-label={`Carrito ${units} ${units === 1 ? "pieza" : "piezas"}`}
            data-testid="menu-cart"
            onClick={openCart}
          >
            <BagIcon />
            <span className={styles.cartCount} data-empty={units === 0 ? "" : undefined} aria-hidden="true">
              {units}
            </span>
          </button>
        </div>

        <div className={styles.body} data-body>
          <h2 id="menu-title" className="sr-only">
            Menú
          </h2>

          <div className={styles.main}>
            <nav aria-label="Menú">
              <ul className={styles.links}>
                {menuLinks.map((link) => {
                  const path = trimSlash(link.href);
                  const current = !link.href.includes("#") && (pathname === path || pathname.startsWith(`${path}/`));
                  return (
                    <li key={link.id}>
                      <Link
                        href={link.href}
                        aria-current={current ? "page" : undefined}
                        data-active={shot.active === link.id ? "" : undefined}
                        data-testid={`menu-link-${link.id}`}
                        onClick={navigate}
                        onPointerEnter={() => show(link.id)}
                        onPointerDown={() => show(link.id)}
                        onFocus={() => show(link.id)}
                      >
                        <span data-line>{link.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className={styles.contact} data-reveal>
              {waHref && phone ? (
                <a className={styles.whatsapp} href={waHref} target="_blank" rel="noopener noreferrer" data-testid="menu-whatsapp">
                  <WhatsAppIcon size={26} />
                  <span>
                    Escríbenos
                    <strong>{formatWhatsAppDisplay(phone)}</strong>
                  </span>
                  <span className="sr-only"> (abre WhatsApp en otra pestaña)</span>
                </a>
              ) : null}
              <SocialLinks social={catalog.settings.social} variant="icons" tone="dark" />
            </div>
          </div>
        </div>
      </div>
    </dialog>
  );
}
