"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Wordmark } from "@/components/brand/Wordmark";
import { useStore } from "@/components/store/StoreProvider";
import { BagIcon, MenuIcon } from "@/components/ui/icons";
import { homeConfig } from "@/config/home.config";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import styles from "./Header.module.css";

const HOME_HERO_OVERLAY = homeConfig.heroVariant === "jardin";

export const NAV = [
  { href: "/tienda/", label: "Tienda" },
  { href: "/drops/", label: "Drops" },
  { href: "/lookbook/", label: "Lookbook" },
] as const;

export function Header() {
  const { cart, hydrated, bump, openPanel, panel } = useStore();
  const pathname = usePathname();
  const [observed, setObserved] = useState<{ path: string; on: boolean } | null>(null);
  const badgeRef = useRef<HTMLSpanElement>(null);
  const units = hydrated ? cart.units : 0;

  // Sobre una foto oscura el header es transparente; al pasarla se vuelve sólido.
  // Antes de la primera observación se usa lo que la portada declara en su config.
  useEffect(() => {
    const target = document.querySelector<HTMLElement>("[data-header-overlay]");
    if (!target) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      // Transparente mientras la foto ocupe la franja del header.
      setObserved({ path: pathname, on: rect.top < 28 && rect.bottom > 28 });
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [pathname]);
  const overlay = observed?.path === pathname ? observed.on : pathname === "/" && HOME_HERO_OVERLAY;

  // Rebote corto del contador al añadir.
  useEffect(() => {
    if (!bump || !badgeRef.current || prefersReducedMotion()) return;
    gsap.fromTo(
      badgeRef.current,
      { scale: 1 },
      { keyframes: [{ scale: 1.45, duration: 0.16, ease: "power2.out" }, { scale: 1, duration: 0.42, ease: "elastic.out(1, 0.45)" }] },
    );
  }, [bump]);

  const isActive = (href: string) => pathname?.startsWith(href.replace(/\/$/, ""));

  return (
    <header className={styles.header} data-site-header data-overlay={overlay ? "" : undefined}>
      <div className={styles.inner}>
        <button
          type="button"
          className={`icon-btn ${styles.menuBtn}`}
          aria-label="Abrir menú"
          aria-haspopup="dialog"
          aria-expanded={panel === "menu"}
          onClick={(e) => openPanel("menu", e.currentTarget)}
        >
          <MenuIcon />
        </button>

        <Link href="/" className={styles.logo} aria-label="ALVENTO, inicio">
          <Wordmark decorative className={styles.wordmark} />
        </Link>

        <nav aria-label="Principal" className={styles.nav}>
          <ul>
            {NAV.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={styles.navLink} aria-current={isActive(item.href) ? "page" : undefined}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className={styles.cartBtn}
          aria-haspopup="dialog"
          aria-expanded={panel === "cart"}
          aria-label={`Carrito, ${units} ${units === 1 ? "pieza" : "piezas"}`}
          data-testid="header-cart"
          onClick={(e) => openPanel("cart", e.currentTarget)}
        >
          <BagIcon className={styles.bagIcon} />
          <span className={styles.cartLabel}>Carrito</span>
          <span ref={badgeRef} className={styles.badge} data-empty={units === 0 ? "" : undefined} aria-hidden="true">
            {units}
          </span>
        </button>
      </div>
    </header>
  );
}
