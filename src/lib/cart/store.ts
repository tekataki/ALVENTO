/**
 * Store externo del carrito para useSyncExternalStore.
 *
 * El sistema externo es localStorage: la bolsa se lee la primera vez que React pide
 * el estado en el cliente, se reconcilia contra el catálogo canónico y se persiste
 * en cada cambio. En el servidor (y durante la hidratación) el carrito está vacío,
 * así no hay diferencias entre el HTML estático y el primer render del cliente.
 */
import { formatMXN } from "@/lib/money";
import type { Catalog } from "@/lib/catalog/types";
import {
  STORAGE_KEY,
  cartReducer,
  parseStoredCart,
  reconcileCart,
  serializeCart,
  type CartAction,
  type CartLine,
  type CartNotice,
} from "./cart";

export interface CartSnapshot {
  lines: CartLine[];
  notices: CartNotice[];
}

export const EMPTY_CART: CartSnapshot = Object.freeze({ lines: [], notices: [] }) as CartSnapshot;

function safeRead(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function safeWrite(lines: CartLine[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, serializeCart(lines));
  } catch {
    /* almacenamiento no disponible: la bolsa vive en memoria */
  }
}

export interface CartStore {
  subscribe: (listener: () => void) => () => void;
  getSnapshot: () => CartSnapshot;
  getServerSnapshot: () => CartSnapshot;
  dispatch: (action: CartAction) => void;
  dismissNotice: (id: string) => void;
  dropNotices: (predicate: (n: CartNotice) => boolean) => void;
}

export function createCartStore(catalog: Pick<Catalog, "products" | "drops">, allowReference: boolean): CartStore {
  let state: CartSnapshot | null = null;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((l) => l());

  const load = (): CartSnapshot => {
    if (state) return state;
    const { lines, notices } = reconcileCart(parseStoredCart(safeRead()), catalog, allowReference, formatMXN);
    state = { lines, notices };
    safeWrite(lines);
    return state;
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    const { lines } = reconcileCart(parseStoredCart(event.newValue), catalog, allowReference, formatMXN);
    state = { lines, notices: state?.notices ?? [] };
    emit();
  };

  return {
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) window.removeEventListener("storage", onStorage);
      };
    },
    getSnapshot: load,
    getServerSnapshot: () => EMPTY_CART,
    dispatch(action) {
      const current = load();
      const next = cartReducer({ lines: current.lines }, action);
      if (next.lines === current.lines) return;
      state = { lines: next.lines, notices: current.notices };
      safeWrite(next.lines);
      emit();
    },
    dismissNotice(id) {
      const current = load();
      state = { lines: current.lines, notices: current.notices.filter((n) => n.id !== id) };
      emit();
    },
    dropNotices(predicate) {
      const current = load();
      const notices = current.notices.filter((n) => !predicate(n));
      if (notices.length === current.notices.length) return;
      state = { lines: current.lines, notices };
      emit();
    },
  };
}

// ── Utilidad: ¿ya estamos en el cliente después de hidratar? ────────────────
const noopSubscribe = () => () => {};
export const hydrationStore = {
  subscribe: noopSubscribe,
  getSnapshot: () => true,
  getServerSnapshot: () => false,
};
