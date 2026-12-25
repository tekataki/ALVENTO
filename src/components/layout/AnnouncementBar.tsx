"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import { announcements } from "@/data/story";
import { useWhatsAppHref } from "./Header";
import styles from "./AnnouncementBar.module.css";

/** Cada mensaje se queda quieto el tiempo suficiente para leerse. */
const HOLD_MS = 6000;

interface Item {
  id: string;
  text: string;
  short: string;
  cta: string;
  href: string;
  external: boolean;
}

/**
 * Barra de anuncios: un mensaje a la vez, quieto y legible. Cambia solo cada 6 s y se
 * detiene si la estás usando (cursor o foco). Al bajar se recoge (html[data-scrolled]).
 * `note` va fija a la izquierda (el aviso de vista previa).
 */
export function AnnouncementBar({ note }: { note?: ReactNode }) {
  const waHref = useWhatsAppHref();
  const [index, setIndex] = useState(0);
  const held = useRef(false);

  const items: Item[] = announcements.flatMap((a): Item[] => {
    if (a.href !== "whatsapp") return [{ id: a.id, text: a.text, short: a.short, cta: a.cta, href: a.href, external: false }];
    return waHref ? [{ id: a.id, text: a.text, short: a.short, cta: a.cta, href: waHref, external: true }] : [];
  });
  const total = items.length;

  useEffect(() => {
    if (total < 2) return;
    const html = document.documentElement;
    const timer = window.setInterval(() => {
      if (held.current || document.hidden || html.hasAttribute("data-scrolled")) return;
      setIndex((i) => (i + 1) % total);
    }, HOLD_MS);
    return () => window.clearInterval(timer);
  }, [total]);

  if (!total) return null;
  const hold = () => {
    held.current = true;
  };
  const release = () => {
    held.current = false;
  };

  return (
    <aside
      className={styles.bar}
      aria-label="Anuncios"
      data-testid="announcement-bar"
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocus={hold}
      onBlur={release}
    >
      {note}
      <ul className={styles.list}>
        {items.map((item, i) => {
          const active = i === index % total;
          const content = (
            <>
              <span className={styles.full}>{item.text}</span>
              <span className={styles.short} aria-hidden="true">
                {item.short}
              </span>
              <span className={styles.cta}>
                <span>{item.cta}</span>
                <ArrowIcon size={14} />
              </span>
            </>
          );
          return (
            <li key={item.id} className={styles.item} data-active={active ? "" : undefined} inert={!active}>
              {item.external ? (
                <a className={styles.link} href={item.href} target="_blank" rel="noopener noreferrer">
                  {content}
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              ) : (
                <Link className={styles.link} href={item.href}>
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </aside>
  );
}
