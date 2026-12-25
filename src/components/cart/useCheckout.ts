"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { buildOrderRequest, createReference } from "@/lib/checkout/order";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/checkout/whatsapp";
import { copyText } from "@/lib/clipboard";
import { SITE_ENV, SITE_URL } from "@/lib/site";

export type CopyState = "idle" | "copying" | "copied" | "error";

/**
 * Sal de la pestaña: la referencia del ticket depende del contenido del carrito y de esta
 * sal, así es la MISMA mientras el pedido no cambie, aunque se abra WhatsApp dos veces.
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
 * Ticket de la solicitud, enlace de WhatsApp y copia de respaldo. Todo se arma en el
 * navegador; el nombre, la ciudad y la nota solo viajan en el mensaje que envía la persona.
 */
export function useCheckout() {
  const { cart, catalog, promoCode, invoiceRequested, customer } = useStore();
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<number | null>(null);

  // La referencia cambia cuando cambia el contenido del carrito.
  const signature = [...cart.ready, ...cart.reserves].map((l) => `${l.reserve ? "a:" : ""}${l.variant.id}:${l.line.quantity}`).join("|");
  const reference = useMemo(() => (signature ? createReference(seededRandom(signature)) : ""), [signature]);

  const order = useMemo(
    () =>
      cart.ready.length || cart.reserves.length
        ? buildOrderRequest({
            cart,
            reference,
            now: new Date(),
            site: SITE_URL,
            env: SITE_ENV,
            catalog: catalog.source,
            promoCode,
            invoiceRequested,
            customer,
            drops: catalog.drops,
          })
        : null,
    [cart, catalog.source, catalog.drops, reference, promoCode, invoiceRequested, customer],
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
    const ok = await copyText(message);
    setCopyState(ok ? "copied" : "error");
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), ok ? 2600 : 6000);
    return ok;
  }, [message]);

  return { order, message, whatsappUrl, copy, copyState };
}
