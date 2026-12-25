"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { MAX_LINE_QUANTITY, lineLabel, resolveCart, type CartLine, type CartNotice, type ResolvedCart } from "@/lib/cart/cart";
import { createCartStore, hydrationStore } from "@/lib/cart/store";
import { checkPurchasable, findVariant, type BlockReason } from "@/lib/catalog/queries";
import type { Catalog } from "@/lib/catalog/types";
import { EMPTY_CUSTOMER, type OrderCustomer } from "@/lib/checkout/order";
import { discountFor, findPromo, normalizeCode, PROMO_PARAMS, type AppliedDiscount } from "@/lib/checkout/promo";
import { promoStore } from "@/lib/checkout/promo-store";
import { whenIntroRevealed } from "@/lib/intro";

export type Panel = "cart" | "menu" | "sizeguide";

export type AddResult =
  /** `reserve` = se apartó (es de un drop que viene): sin precio y sin pagar nada. */
  | { ok: true; quantity: number; capped: boolean; reserve: boolean }
  | { ok: false; reason: BlockReason | "limit" };

interface Toast {
  id: number;
  /** Prenda agregada, código aplicado o un aviso suelto. */
  kind: "added" | "promo" | "note";
  title: string;
  detail: string;
  /** Variante añadida (para la miniatura del aviso). */
  variantId?: string;
  /** La pieza se apartó del próximo drop. */
  reserve?: boolean;
}

interface StoreContextValue {
  catalog: Catalog;
  allowReference: boolean;
  hydrated: boolean;
  lines: CartLine[];
  cart: ResolvedCart;
  notices: CartNotice[];
  dismissNotice: (id: string) => void;
  addToCart: (variantId: string, quantity: number) => AddResult;
  setQuantity: (variantId: string, quantity: number) => void;
  /** Cambia una línea a otra talla (o color) sin perder su lugar. */
  swapVariant: (from: string, to: string) => void;
  removeLine: (variantId: string) => void;
  undoRemove: () => void;
  lastRemoved: { line: CartLine; index: number; label: string } | null;
  clearCart: () => void;
  panel: Panel | null;
  openPanel: (panel: Panel, trigger?: HTMLElement | null) => void;
  closePanel: (options?: { restoreFocus?: boolean }) => void;
  sizeGuideProductId: string | null;
  openSizeGuide: (productId: string, trigger?: HTMLElement | null) => void;
  announce: (message: string) => void;
  toast: Toast | null;
  dismissToast: () => void;
  /** Cupón activo (solo el código; nunca el correo). */
  promoCode: string | null;
  /** Aplica un cupón; devuelve false si no existe. */
  applyPromo: (raw: string) => boolean;
  clearPromo: () => void;
  /** Descuento calculado sobre el subtotal con precio. */
  discount: AppliedDiscount | null;
  /** "Necesito factura": va en el ticket de WhatsApp. No se persiste. */
  invoiceRequested: boolean;
  setInvoiceRequested: (value: boolean) => void;
  /** Nombre, ciudad y nota para el pedido. Viven en memoria: nunca se guardan aquí. */
  customer: OrderCustomer;
  setCustomer: (patch: Partial<OrderCustomer>) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore debe usarse dentro de <StoreProvider>");
  return ctx;
}

/**
 * Estado único de la tienda: carrito (store externo persistido), paneles modales
 * (uno a la vez), avisos accesibles y confirmación visual.
 */
export function StoreProvider({ catalog, allowReference, children }: { catalog: Catalog; allowReference: boolean; children: ReactNode }) {
  const [store] = useState(() => createCartStore(catalog, allowReference));
  const snapshot = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const hydrated = useSyncExternalStore(hydrationStore.subscribe, hydrationStore.getSnapshot, hydrationStore.getServerSnapshot);
  const lines = snapshot.lines;

  const [lastRemoved, setLastRemoved] = useState<StoreContextValue["lastRemoved"]>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [sizeGuideProductId, setSizeGuideProductId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [liveMessage, setLiveMessage] = useState("");
  const returnFocus = useRef<HTMLElement | null>(null);

  const cart = useMemo(() => resolveCart(lines, catalog, allowReference), [lines, catalog, allowReference]);

  const promoCode = useSyncExternalStore(promoStore.subscribe, promoStore.getSnapshot, promoStore.getServerSnapshot);
  const discount = useMemo(() => discountFor(promoCode, cart.subtotalCents), [promoCode, cart.subtotalCents]);
  const [invoiceRequested, setInvoiceRequested] = useState(false);
  const [customer, updateCustomer] = useState<OrderCustomer>(EMPTY_CUSTOMER);
  const setCustomer = useCallback((patch: Partial<OrderCustomer>) => updateCustomer((c) => ({ ...c, ...patch })), []);

  const announce = useCallback((message: string) => {
    setLiveMessage("");
    window.setTimeout(() => setLiveMessage(message), 40);
  }, []);

  const addToCart = useCallback(
    (variantId: string, quantity: number): AddResult => {
      const ref = findVariant(catalog, variantId);
      if (!ref) return { ok: false, reason: "unavailable" };
      const check = checkPurchasable(catalog, ref.product, ref.variant, allowReference);
      if (!check.ok) return { ok: false, reason: check.reason };
      const current = lines.find((l) => l.variantId === variantId)?.quantity ?? 0;
      const max = Math.min(check.maxQuantity, MAX_LINE_QUANTITY);
      const label = lineLabel(ref.product, ref.color, ref.variant);
      if (current >= max) {
        announce(check.reserve ? `Ya apartaste ${max} piezas de ${label}, es el máximo.` : `No hay más piezas disponibles de ${label}.`);
        return { ok: false, reason: "limit" };
      }
      const nextQty = Math.min(current + quantity, max);
      store.dispatch({ type: "add", variantId, quantity, max, priceCents: check.unitPriceCents, now: Date.now() });
      const units = cart.units + (nextQty - current);
      const inCart = `Tienes ${units} ${units === 1 ? "pieza" : "piezas"} en el carrito.`;
      setToast({ id: Date.now(), kind: "added", title: check.reserve ? "Falta un toque para apartarla" : "Ya está en tu carrito", detail: label, variantId, reserve: check.reserve });
      announce(check.reserve ? `Apartaste ${label}. No pagas nada. ${inCart}` : `Ya está en tu carrito: ${label}. ${inCart}`);
      return { ok: true, quantity: nextQty, capped: current + quantity > max, reserve: check.reserve };
    },
    [catalog, allowReference, lines, cart.units, announce, store],
  );

  const setQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const ref = findVariant(catalog, variantId);
      if (!ref) return;
      const check = checkPurchasable(catalog, ref.product, ref.variant, allowReference);
      const max = check.ok ? Math.min(check.maxQuantity, MAX_LINE_QUANTITY) : 0;
      const label = lineLabel(ref.product, ref.color, ref.variant);
      if (quantity <= 0) {
        const index = lines.findIndex((l) => l.variantId === variantId);
        const line = lines[index];
        if (line) setLastRemoved({ line, index, label });
        store.dispatch({ type: "remove", variantId });
        announce(`Quitaste ${label} del carrito.`);
        return;
      }
      store.dispatch({ type: "set", variantId, quantity, max: Math.max(max, 1) });
      announce(`${label}: ${Math.min(quantity, Math.max(max, 1))} en el carrito.`);
    },
    [catalog, allowReference, lines, announce, store],
  );

  const swapVariant = useCallback(
    (from: string, to: string) => {
      const ref = findVariant(catalog, to);
      if (!ref || from === to) return;
      const check = checkPurchasable(catalog, ref.product, ref.variant, allowReference);
      if (!check.ok) return;
      store.dispatch({ type: "swap", from, to, max: Math.min(check.maxQuantity, MAX_LINE_QUANTITY), priceCents: check.unitPriceCents });
      store.dropNotices((n) => n.variantId === from);
      announce(`Cambiaste a ${lineLabel(ref.product, ref.color, ref.variant)}.`);
    },
    [catalog, allowReference, announce, store],
  );

  const removeLine = useCallback(
    (variantId: string) => {
      const index = lines.findIndex((l) => l.variantId === variantId);
      const line = lines[index];
      if (!line) return;
      const ref = findVariant(catalog, variantId);
      const label = ref ? lineLabel(ref.product, ref.color, ref.variant) : "Prenda";
      setLastRemoved({ line, index, label });
      store.dispatch({ type: "remove", variantId });
      store.dropNotices((n) => n.variantId === variantId);
      announce(`Quitaste ${label} del carrito.`);
    },
    [catalog, lines, announce, store],
  );

  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    store.dispatch({ type: "restore", line: lastRemoved.line, index: lastRemoved.index });
    announce(`${lastRemoved.label} volvió al carrito.`);
    setLastRemoved(null);
  }, [lastRemoved, announce, store]);

  const clearCart = useCallback(() => {
    store.dispatch({ type: "clear" });
    store.dropNotices(() => true);
    setLastRemoved(null);
    announce("Vaciaste el carrito.");
  }, [announce, store]);

  // ── Paneles: solo uno toma el foco a la vez ──────────────────────────────
  const openPanel = useCallback((next: Panel, trigger?: HTMLElement | null) => {
    returnFocus.current = trigger ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    // Safari no enfoca los botones al tocarlos: así el <dialog> sabe a dónde regresar.
    trigger?.focus({ preventScroll: true });
    setToast(null);
    setPanel(next);
  }, []);

  const closePanel = useCallback((options?: { restoreFocus?: boolean }) => {
    const target = returnFocus.current;
    setPanel(null);
    returnFocus.current = null;
    if (options?.restoreFocus !== false && target && document.contains(target)) {
      window.requestAnimationFrame(() => target.focus({ preventScroll: true }));
    }
  }, []);

  const openSizeGuide = useCallback(
    (productId: string, trigger?: HTMLElement | null) => {
      setSizeGuideProductId(productId);
      openPanel("sizeguide", trigger);
    },
    [openPanel],
  );

  // ¿Dedo o teclado? El aro de foco solo estorba cuando se toca la pantalla.
  useEffect(() => {
    const html = document.documentElement;
    const onPointer = (e: PointerEvent) => html.toggleAttribute("data-dedo", e.pointerType === "touch");
    const onKey = () => html.removeAttribute("data-dedo");
    document.addEventListener("pointerdown", onPointer, { capture: true, passive: true });
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("pointerdown", onPointer, true);
      document.removeEventListener("keydown", onKey, true);
      html.removeAttribute("data-dedo");
    };
  }, []);

  // Bloqueo de scroll mientras hay un panel modal abierto (sistema externo: <html>).
  useEffect(() => {
    const html = document.documentElement;
    if (panel) html.setAttribute("data-scroll-lock", "");
    else html.removeAttribute("data-scroll-lock");
    return () => html.removeAttribute("data-scroll-lock");
  }, [panel]);

  // El aviso visual se retira solo; el lector de pantalla ya recibió el mensaje.
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), toast.kind === "added" ? 4200 : 7000);
    return () => window.clearTimeout(t);
  }, [toast]);

  const dismissToast = useCallback(() => setToast(null), []);

  const applyPromo = useCallback(
    (raw: string) => {
      const code = promoStore.apply(raw);
      const promo = findPromo(code);
      if (promo) announce(`Código ${promo.code} aplicado: ${promo.percent} % de descuento.${promo.athlete ? ` Apoyas a ${promo.athlete.name}.` : ""}`);
      return Boolean(promo);
    },
    [announce],
  );

  const clearPromo = useCallback(() => {
    promoStore.clear();
    announce("Quitaste el código.");
  }, [announce]);

  // Regreso de la página de pago (?pago=listo o ?pago=cancelado, ver src/lib/checkout/card.ts).
  useEffect(() => {
    const url = new URL(window.location.href);
    const state = url.searchParams.get("pago");
    if (!state) return;
    url.searchParams.delete("pago");
    window.history.replaceState(window.history.state, "", url);
    const paid = state === "listo";
    // Lo pagado sale del carrito; lo apartado no iba en el cobro y se queda para mandarse.
    const kept = resolveCart(store.getSnapshot().lines, catalog, allowReference).reserves.map((l) => l.line);
    if (paid) store.dispatch({ type: "replace", lines: kept });
    whenIntroRevealed(() => {
      setToast(
        paid
          ? {
              id: Date.now(),
              kind: "note",
              title: "Pago recibido, gracias",
              detail: kept.length ? "Te escribimos para la entrega. Lo que apartaste sigue en tu carrito." : "Te escribimos por WhatsApp para la entrega.",
            }
          : { id: Date.now(), kind: "note", title: "No se cobró nada", detail: "Tu carrito sigue como lo dejaste." },
      );
    });
  }, [store, catalog, allowReference]);

  // Enlace de atleta (?atleta=CODIGO o ?codigo=CODIGO): se aplica solo, avisa cuando la
  // apertura ya dejó ver la tienda y la dirección queda limpia para compartirse.
  useEffect(() => {
    const url = new URL(window.location.href);
    const raw = PROMO_PARAMS.map((p) => url.searchParams.get(p)).find((v) => v?.trim());
    if (!raw) return;
    PROMO_PARAMS.forEach((p) => url.searchParams.delete(p));
    window.history.replaceState(window.history.state, "", url);
    const promo = findPromo(promoStore.apply(raw));
    whenIntroRevealed(() => {
      setToast(
        promo
          ? {
              id: Date.now(),
              kind: "promo",
              title: `${promo.code}, −${promo.percent} %`,
              detail: promo.athlete ? `Apoyas a ${promo.athlete.name}. Ya está en tu carrito.` : "Ya está en tu carrito.",
            }
          : { id: Date.now(), kind: "note", title: "Ese código no existe", detail: `Revisa ${normalizeCode(raw).slice(0, 24)} con quien te lo pasó.` },
      );
      announce(promo ? `Código ${promo.code} aplicado: ${promo.percent} % de descuento.` : "Ese código no existe.");
    });
  }, [announce]);

  const value = useMemo<StoreContextValue>(
    () => ({
      catalog,
      allowReference,
      hydrated,
      lines,
      cart,
      notices: snapshot.notices,
      dismissNotice: store.dismissNotice,
      addToCart,
      setQuantity,
      swapVariant,
      removeLine,
      undoRemove,
      lastRemoved,
      clearCart,
      panel,
      openPanel,
      closePanel,
      sizeGuideProductId,
      openSizeGuide,
      announce,
      toast,
      dismissToast,
      promoCode,
      applyPromo,
      clearPromo,
      discount,
      invoiceRequested,
      setInvoiceRequested,
      customer,
      setCustomer,
    }),
    [
      catalog,
      allowReference,
      hydrated,
      lines,
      cart,
      snapshot.notices,
      store,
      addToCart,
      setQuantity,
      swapVariant,
      removeLine,
      undoRemove,
      lastRemoved,
      clearCart,
      panel,
      openPanel,
      closePanel,
      sizeGuideProductId,
      openSizeGuide,
      announce,
      toast,
      dismissToast,
      promoCode,
      applyPromo,
      clearPromo,
      discount,
      invoiceRequested,
      customer,
      setCustomer,
    ],
  );

  return (
    <StoreContext.Provider value={value}>
      {children}
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveMessage}
      </p>
    </StoreContext.Provider>
  );
}
