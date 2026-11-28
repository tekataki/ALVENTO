/**
 * Cupón activo del navegador (useSyncExternalStore). Solo guarda el código:
 * el correo nunca se almacena en el navegador.
 */
import { findPromo } from "./promo";

const KEY = "alvento:cupon:v1";
type Listener = () => void;
const listeners = new Set<Listener>();
let cached: string | null | undefined;

function read(): string | null {
  try {
    const value = window.localStorage.getItem(KEY);
    return findPromo(value)?.code ?? null;
  } catch {
    return null;
  }
}

function emit() {
  listeners.forEach((l) => l());
}

function onStorage(event: StorageEvent) {
  if (event.key !== KEY) return;
  cached = read();
  emit();
}

export const promoStore = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    if (listeners.size === 1) window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot(): string | null {
    if (cached === undefined) cached = read();
    return cached;
  },
  getServerSnapshot(): string | null {
    return null;
  },
  /** Aplica un cupón válido; devuelve el código normalizado o null si no existe. */
  apply(raw: string): string | null {
    const promo = findPromo(raw);
    if (!promo) return null;
    try {
      window.localStorage.setItem(KEY, promo.code);
    } catch {
      /* sin almacenamiento: queda solo en memoria */
    }
    cached = promo.code;
    emit();
    return promo.code;
  },
  clear() {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      /* noop */
    }
    cached = null;
    emit();
  },
};
