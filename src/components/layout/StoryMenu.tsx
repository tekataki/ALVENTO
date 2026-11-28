"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from "react";
import { Photo } from "@/components/Photo";
import { Wordmark } from "@/components/brand/Wordmark";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowUpRightIcon, BagIcon, InstagramIcon, TikTokIcon, WhatsAppIcon, YouTubeIcon } from "@/components/ui/icons";
import { shopLinks, storyLinks, type NavLink } from "@/data/navigation";
import { menuStory } from "@/data/story";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { MENU_ID, MenuGlyph, displayPhone, headerCartButton, menuToggleButton, useWhatsAppHref } from "./Header";
import styles from "./StoryMenu.module.css";

type PhotoLink = NavLink & { image: string; n: string | null };

/** Enlaces con foto (la columna visual de escritorio): numerados los de tienda. */
const SHOTS: PhotoLink[] = [
  ...shopLinks.map((l, i) => ({ ...l, n: String(i + 1).padStart(2, "0") })),
  ...storyLinks.map((l) => ({ ...l, n: null })),
].filter((l): l is PhotoLink => Boolean(l.image));
const FIRST_SHOT = SHOTS[0]?.id ?? null;

// location.search sin useSearchParams (en el layout estático exigiría Suspense). Se vuelve
// a leer en cada render (abrir el menú lo provoca) y con atrás/adelante.
const subscribeHistory = (onChange: () => void) => {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
};
const readSearch = () => window.location.search;
const serverSearch = () => "";

const trimSlash = (path: string) => (path.length > 1 ? path.replace(/\/+$/, "") : path);

/** ¿El enlace apunta a la página actual? `nested` también marca sus subpáginas (/drops/drop-001/). */
function isCurrent(href: string, pathname: string, search: string, nested: boolean): boolean {
  if (href.includes("#")) return false;
  const url = new URL(href, "https://alvento.local");
  const path = trimSlash(url.pathname);
  const here = trimSlash(pathname);
  if (nested ? here !== path && !here.startsWith(`${path}/`) : here !== path) return false;
  const params = new URLSearchParams(search);
  const wanted = Array.from(url.searchParams.entries());
  if (!wanted.length) return nested || (!params.has("categoria") && !params.has("para"));
  return wanted.every(([key, value]) => params.get(key) === value);
}

/** Clics normales navegan y cierran; Ctrl/Cmd + clic (pestaña nueva) deja el menú abierto. */
const isPlainClick = (e: MouseEvent) => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);

/**
 * Menú de historia (panel "menu"): pantalla completa en móvil y panel grande en escritorio.
 * Tienda numerada (01…05), historia, bloque de marca, WhatsApp y redes. En escritorio, la
 * foto del enlace en hover entra con un barrido. <dialog> nativo: Escape, foco atrapado y
 * regreso del foco a la hamburguesa (closePanel).
 */
export function StoryMenu() {
  const { panel, closePanel, openPanel, cart, hydrated, catalog } = useStore();
  const open = panel === "menu";
  const pathname = usePathname() ?? "/";
  const search = useSyncExternalStore(subscribeHistory, readSearch, serverSearch);
  const waHref = useWhatsAppHref();
  const phone = displayPhone(catalog.settings.whatsapp.phone);
  const units = hydrated ? cart.units : 0;

  const dialogRef = useRef<HTMLDialogElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const openRef = useRef(open);
  const [shot, setShot] = useState<{ active: string | null; prev: string | null }>({ active: FIRST_SHOT, prev: null });

  const { social } = catalog.settings;
  const socials = [
    social.instagram ? { ...social.instagram, label: "Instagram", Icon: InstagramIcon } : null,
    social.tiktok ? { ...social.tiktok, label: "TikTok", Icon: TikTokIcon } : null,
    social.youtube ? { ...social.youtube, label: "YouTube", Icon: YouTubeIcon } : null,
  ].filter((s): s is NonNullable<typeof s> => s !== null);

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
    const wide = window.matchMedia("(min-width: 1024px)").matches;
    // Móvil: cortina que baja. Escritorio: el panel se abre desde la hamburguesa (izquierda).
    const hidden = wide ? "inset(0% 100% 0% 0% round 24px)" : "inset(0% 0% 100% 0% round 0px)";
    const shown = wide ? "inset(0% 0% 0% 0% round 24px)" : "inset(0% 0% 0% 0% round 0px)";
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
          .fromTo(box, { clipPath: hidden }, { clipPath: shown, duration: wide ? 0.78 : 0.7, ease: "alvento-in-out" }, 0)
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
  const activeShot = SHOTS.find((l) => l.id === shot.active) ?? null;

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

      <div ref={panelRef} className={`${styles.panel} on-dark`} data-tone="dark">
        <div className={styles.bar}>
          <button
            ref={closeRef}
            type="button"
            className={`${styles.close} roll-host`}
            aria-label="Cerrar menú"
            data-testid="menu-close"
            onClick={() => closePanel()}
          >
            <MenuGlyph />
            <span className={styles.closeLabel} aria-hidden="true">
              <RollLabel>Cerrar</RollLabel>
            </span>
          </button>

          <Link href="/" className={styles.logo} aria-label="ALVENTO, inicio" onClick={navigate}>
            <Wordmark decorative className={styles.wordmark} />
          </Link>

          <button
            type="button"
            className={styles.cart}
            aria-haspopup="dialog"
            aria-label={`Carrito, ${units} ${units === 1 ? "pieza" : "piezas"}`}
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
            <nav aria-labelledby="menu-shop" className={styles.shop}>
              <p id="menu-shop" className={`eyebrow ${styles.kicker}`} data-reveal>
                Tienda
              </p>
              <ol className={styles.shopList}>
                {shopLinks.map((link, i) => (
                  <li key={link.id} className={styles.shopItem}>
                    <Link
                      href={link.href}
                      className={`${styles.shopLink} roll-host`}
                      aria-current={isCurrent(link.href, pathname, search, false) ? "page" : undefined}
                      data-testid={`menu-link-${link.id}`}
                      onClick={navigate}
                      onPointerEnter={() => show(link.id)}
                      onFocus={() => show(link.id)}
                    >
                      <span className={styles.line} data-line>
                        <span className={`${styles.num} mono`} aria-hidden="true">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                        <span className={styles.text}>
                          <span className={styles.label}>
                            <RollLabel>{link.label}</RollLabel>
                          </span>
                          {link.hint ? <span className={styles.hint}>{link.hint}</span> : null}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </nav>

            <div className={styles.side}>
              <nav aria-labelledby="menu-story" className={styles.story}>
                <p id="menu-story" className={`eyebrow ${styles.kicker}`} data-reveal>
                  Historia
                </p>
                <ul className={styles.storyList}>
                  {storyLinks.map((link) => (
                    <li key={link.id} data-reveal>
                      <Link
                        href={link.href}
                        className={`${styles.storyLink} roll-host`}
                        aria-current={isCurrent(link.href, pathname, search, true) ? "page" : undefined}
                        data-testid={`menu-link-${link.id}`}
                        onClick={navigate}
                        onPointerEnter={() => show(link.id)}
                        onFocus={() => show(link.id)}
                      >
                        <span className={styles.storyLabel}>
                          <RollLabel>{link.label}</RollLabel>
                          <ArrowUpRightIcon size={16} className={styles.storyArrow} />
                        </span>
                        {link.hint ? <span className={styles.storyHint}>{link.hint}</span> : null}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>

              <div className={styles.note} data-reveal>
                <p className={`eyebrow ${styles.kicker}`}>{menuStory.kicker}</p>
                <p className={`serif ${styles.noteTitle}`}>{menuStory.title}</p>
                <p className={styles.noteText}>{menuStory.text}</p>
              </div>

              {waHref || socials.length ? (
                <div className={styles.contact} data-reveal>
                  {waHref ? (
                    <a className={styles.whatsapp} href={waHref} target="_blank" rel="noopener noreferrer" data-testid="menu-whatsapp">
                      <span className={styles.waIcon}>
                        <WhatsAppIcon size={22} />
                      </span>
                      <span className={styles.waText}>
                        <span className={styles.waLabel}>Pedidos y dudas por WhatsApp</span>
                        {phone ? <span className={`${styles.waPhone} mono`}>{phone}</span> : null}
                      </span>
                      <ArrowUpRightIcon className={styles.waArrow} />
                      <span className="sr-only"> (se abre en otra pestaña)</span>
                    </a>
                  ) : null}
                  {socials.length ? (
                    <ul className={styles.socials} aria-label="Redes de ALVENTO">
                      {socials.map(({ label, handle, url, Icon }) => (
                        <li key={label}>
                          <a
                            className={styles.social}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${label} de ALVENTO: ${handle} (se abre en otra pestaña)`}
                          >
                            <Icon size={18} />
                            <span>{handle}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          {SHOTS.length ? (
            <div className={styles.visual} aria-hidden="true" data-reveal>
              {SHOTS.map((link) => (
                <div
                  key={link.id}
                  className={styles.shot}
                  data-state={link.id === shot.active ? "active" : link.id === shot.prev ? "prev" : undefined}
                >
                  {/* Solo se ve (y se descarga) desde 1280 px: en pantallas menores la columna es display: none. */}
                  <Photo id={link.image} sizes="(min-width: 1280px) 30vw, 1px" alt="" className={styles.shotPicture} imgClassName={styles.shotImg} />
                </div>
              ))}
              {activeShot ? (
                <p key={activeShot.id} className={styles.caption}>
                  {activeShot.n ? <span className="mono">{activeShot.n}</span> : null}
                  <span>{activeShot.label}</span>
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </dialog>
  );
}
