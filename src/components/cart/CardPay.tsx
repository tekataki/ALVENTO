"use client";

import { useState } from "react";
import { canPayByCard, createCardCheckout, type CardError } from "@/lib/checkout/card";
import type { OrderRequest } from "@/lib/checkout/order";
import { formatMXN } from "@/lib/money";
import styles from "./CardPay.module.css";

const ERRORS: Record<CardError, string> = {
  price: "Ese precio cambió. Vuelve a cargar la página o mándanos tu pedido por WhatsApp.",
  stock: "Algo de tu carrito se acaba de agotar. Mándanos tu pedido por WhatsApp y lo vemos.",
  network: "No se pudo abrir el pago y no se te cobró nada. Inténtalo otra vez o mándalo por WhatsApp.",
};

/** "Pagar con tarjeta": solo aparece si el cobro está conectado (ver src/lib/checkout/card.ts). */
export function CardPay({ order }: { order: OrderRequest | null }) {
  const [state, setState] = useState<"idle" | "opening" | CardError>("idle");
  if (!canPayByCard(order)) return null;

  const pay = async () => {
    if (state === "opening") return;
    setState("opening");
    const result = await createCardCheckout(order);
    if (result.ok) window.location.assign(result.url);
    else setState(result.error);
  };

  return (
    <div className={styles.root}>
      <button type="button" className="btn btn--lg btn--block" onClick={() => void pay()} aria-busy={state === "opening" || undefined} data-testid="card-checkout">
        {state === "opening" ? "Abriendo el pago seguro…" : `Pagar con tarjeta, ${formatMXN(order.estimatedTotalCents!)}`}
      </button>
      <p className={styles.message} role="status">
        {state === "idle" || state === "opening" ? "" : ERRORS[state]}
      </p>
    </div>
  );
}
