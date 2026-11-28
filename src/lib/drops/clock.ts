/**
 * Reloj compartido para useSyncExternalStore: emite una vez por segundo (alineado
 * al segundo) y al volver a la pestaña, para recalcular contra la fecha objetivo.
 */
type Listener = () => void;

let now = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<Listener>();

const read = () => Math.floor(Date.now() / 1000) * 1000;

function tick() {
  now = read();
  listeners.forEach((l) => l());
  schedule();
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
}

function onVisible() {
  if (document.visibilityState === "visible") tick();
}

export const clock = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    if (listeners.size === 1) {
      now = read();
      schedule();
      document.addEventListener("visibilitychange", onVisible);
    }
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
      }
    };
  },
  getSnapshot(): number {
    if (!now) now = read();
    return now;
  },
  getServerSnapshot(): number | null {
    return null;
  },
};

export const noopSubscribe = () => () => {};
