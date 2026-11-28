"use client";

import { useCallback, useMemo, useState } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { buildOrderRequest, createReference } from "@/lib/checkout/order";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/checkout/whatsapp";
import { SITE_ENV, SITE_URL } from "@/lib/site";

export type CopyState = "idle" | "copying" | "copied" | "error";

/** Resumen de la solicitud, enlace de WhatsApp (si está confirmado) y copia. */
export function useCheckout() {
  const { cart, catalog } = useStore();
  const [copyState, setCopyState] = useState<CopyState>("idle");

  // La referencia cambia cuando cambia el contenido del carrito.
  const signature = cart.ready.map((l) => `${l.variant.id}:${l.line.quantity}`).join("|");
  const reference = useMemo(() => (signature ? createReference() : ""), [signature]);

  const order = useMemo(
    () =>
      cart.ready.length
        ? buildOrderRequest({
            cart,
            channel: catalog.settings.whatsapp.status === "confirmed" ? "whatsapp" : "copy",
            reference,
            now: new Date(),
            site: SITE_URL,
            env: SITE_ENV,
            catalog: catalog.source,
          })
        : null,
    [cart, catalog.settings.whatsapp.status, catalog.source, reference],
  );

  const message = useMemo(() => (order ? buildOrderMessage(order) : ""), [order]);
  const whatsappUrl =
    order && catalog.settings.whatsapp.status === "confirmed"
      ? buildWhatsAppUrl(catalog.settings.whatsapp.phone, message)
      : null;

  const copy = useCallback(async () => {
    if (!message) return false;
    setCopyState("copying");
    const done = () => {
      setCopyState("copied");
      window.setTimeout(() => setCopyState("idle"), 2600);
      return true;
    };
    try {
      await navigator.clipboard.writeText(message);
      return done();
    } catch {
      // Respaldo para navegadores sin Clipboard API o sin permiso.
      try {
        const area = document.createElement("textarea");
        area.value = message;
        area.setAttribute("readonly", "");
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        const ok = document.execCommand("copy");
        area.remove();
        if (ok) return done();
      } catch {
        /* sigue al estado de error */
      }
      setCopyState("error");
      return false;
    }
  }, [message]);

  return { order, message, whatsappUrl, copy, copyState, setCopyState };
}
