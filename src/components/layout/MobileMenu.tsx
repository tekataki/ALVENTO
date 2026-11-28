"use client";

import Link from "next/link";
import { useStore } from "@/components/store/StoreProvider";
import { Sheet } from "@/components/ui/Sheet";
import { CloseIcon } from "@/components/ui/icons";
import styles from "./MobileMenu.module.css";

const LINKS = [
  { href: "/tienda/", label: "Tienda" },
  { href: "/drops/", label: "Drops" },
  { href: "/lookbook/", label: "Lookbook" },
  { href: "/#carrito", label: "Carrito" },
] as const;

export function MobileMenu() {
  const { panel, closePanel, cart, hydrated } = useStore();
  const open = panel === "menu";

  return (
    <Sheet open={open} onClose={() => closePanel()} labelledBy="menu-title" placement="menu" testId="mobile-menu">
      <div className={styles.top}>
        <h2 id="menu-title" className="label">
          Menú
        </h2>
        <button type="button" className="icon-btn" aria-label="Cerrar menú" onClick={() => closePanel()} data-autofocus>
          <CloseIcon />
        </button>
      </div>
      <nav aria-label="Secciones" className={styles.nav}>
        <ul>
          {LINKS.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={styles.link} onClick={() => closePanel({ restoreFocus: false })}>
                <span>{link.label}</span>
                {link.label === "Carrito" && hydrated && cart.units > 0 ? (
                  <span className={styles.count}>{cart.units}</span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <p className={`${styles.foot} muted`}>Streetwear mexicano · Siluetas amplias y estructuradas</p>
    </Sheet>
  );
}
