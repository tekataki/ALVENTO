"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { buildOrderRequest, createReference } from "@/lib/checkout/order";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/checkout/whatsapp";
import { SITE_ENV, SITE_URL } from "@/lib/site";

export type CopyState = "idle" | "copying" | "copied" | "error";

/**
 * Sal de la pestaña: la referencia del ticket depende del contenido del carrito y de
 * esta sal, así el panel y la sección #carrito muestran y envían la MISMA referencia
 * para el mismo carrito (cambia cuando cambia el contenido, como antes).
 */
const SESSION_SALT = Math.floor(Math.random() * 0x7fffffff);

/** FNV-1a + mulberry32: pseudoaleatorio estable por firma del carrito. */
function seededRandom(signature: string): () => number {
  let hash = 0x811c9dc5 ^ SESSION_SALT;
  for (let i = 0; i < signature.length; i++) {
    hash ^= signature.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  let seed = hash >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Ticket de la solicitud (con cupón y factura), enlace de WhatsApp y copia de respaldo.
 * El ticket se arma en el navegador con datos del catálogo: no lleva datos personales.
 */
export function useCheckout() {
  const { cart, catalog, promoCode, invoiceRequested } = useStore();
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<number | null>(null);

  // La referencia cambia cuando cambia el contenido del carrito.
  const signature = cart.ready.map((l) => `${l.variant.id}:${l.line.quantity}`).join("|");
  const reference = useMemo(() => (signature ? createReference(seededRandom(signature)) : ""), [signature]);

  const order = useMemo(
    () =>
      cart.ready.length
        ? buildOrderRequest({
            cart,
            reference,
            now: new Date(),
            site: SITE_URL,
            env: SITE_ENV,
            catalog: catalog.source,
            promoCode,
            invoiceRequested,
          })
        : null,
    [cart, catalog.source, reference, promoCode, invoiceRequested],
  );

  // El cupón viaja aunque todo sea por cotizar (buildOrderMessage lo anota).
  const message = useMemo(() => (order ? buildOrderMessage(order) : ""), [order]);
  const whatsappUrl =
    order && catalog.settings.whatsapp.status === "confirmed"
      ? buildWhatsAppUrl(catalog.settings.whatsapp.phone, message)
      : null;

  useEffect(
    () => () => {
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    },
    [],
  );

  const copy = useCallback(async () => {
    if (!message) return false;
    if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    setCopyState("copying");
    const done = () => {
      setCopyState("copied");
      resetTimer.current = window.setTimeout(() => setCopyState("idle"), 2600);
      return true;
    };
    try {
      await navigator.clipboard.writeText(message);
      return done();
    } catch {
      // Respaldo para navegadores sin Clipboard API o sin permiso. Con un diálogo modal
      // abierto, el resto del documento es inerte: el área temporal va dentro del diálogo.
      try {
        const area = document.createElement("textarea");
        area.value = message;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        const host = document.querySelector<HTMLElement>("dialog[open]") ?? document.body;
        host.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        if (ok) return done();
      } catch {
        /* sigue al estado de error */
      }
      setCopyState("error");
      resetTimer.current = window.setTimeout(() => setCopyState("idle"), 6000);
      return false;
    }
  }, [message]);

  return { order, message, whatsappUrl, copy, copyState, setCopyState };
}
