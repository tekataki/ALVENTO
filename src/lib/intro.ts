/**
 * Arranque de la intro (se inserta inline en <head> y corre antes del primer cuadro).
 *
 * Reproduce la intro solo en el primer acceso a la portada de la sesión. Se omite con
 * un ancla (#prendas, #carrito…) o en cualquier página interna. Marca la sesión al
 * empezar, así volver atrás desde la tienda no la repite.
 *
 * Salida segura: si el JavaScript de la página no toma el control a tiempo, la intro
 * se retira sola; Escape y "Saltar intro" funcionan incluso antes de hidratar.
 *
 * Entrada del hero: solo cuando corre la intro (con movimiento permitido) marca
 * <html data-hero-enter>; el texto del hero se pinta bajo la capa de la intro (cuenta para
 * LCP) y entra animado con la revelación. En visitas repetidas de la sesión no hay marca:
 * el eslogan se ve desde el primer cuadro. Si el hero no toma el control a tiempo, la marca
 * se quita y el texto aparece con un fundido corto (html[data-hero-late]); nunca queda oculto.
 */
export const INTRO_SESSION_KEY = "alvento:intro";

/** Evento en `window`: la capa de la intro empieza a retirarse y la portada queda a la vista. */
export const INTRO_REVEAL_EVENT = "alvento:intro-reveal";

/**
 * Salidas automáticas (ms) si el JavaScript no llega. La intro completa dura ≈ 4.2 s
 * desde que hidrata; la red de seguridad nunca la corta.
 */
export const INTRO_FAILSAFE_MS = { play: 7000, reduced: 1400 } as const;

/**
 * Si el hero no tomó el control a tiempo, su texto y su foto se asientan con CSS
 * (html[data-hero-late], ver Hero.module.css) en vez de aparecer de golpe. La marca
 * se retira cuando termina ese asentamiento (ms).
 */
export const HERO_LATE_MS = 1800;

export function introBootScript(basePath: string): string {
  const base = JSON.stringify(basePath);
  const key = JSON.stringify(INTRO_SESSION_KEY);
  return `(function(){var d=document.documentElement;try{var b=${base},p=location.pathname;if(!(p===b+"/"||p===b||p===b+"/index.html"))return;if(location.hash)return;var r=matchMedia("(prefers-reduced-motion: reduce)").matches,h=function(){if(window.__alventoHeroActive||!d.hasAttribute("data-hero-enter"))return;d.removeAttribute("data-hero-enter");d.setAttribute("data-hero-late","");setTimeout(function(){d.removeAttribute("data-hero-late")},${HERO_LATE_MS})};var s=sessionStorage;if(s.getItem(${key})==="1")return;if(!r)d.setAttribute("data-hero-enter","");s.setItem(${key},"1");d.setAttribute("data-intro",r?"reduced":"play");var done=function(){var v=d.getAttribute("data-intro");if(v==="play"||v==="reduced")d.setAttribute("data-intro","done")},skip=function(){if(!window.__alventoIntroActive){done();h()}};window.__alventoIntroDone=done;window.__alventoIntroTimer=setTimeout(skip,r?${INTRO_FAILSAFE_MS.reduced}:${INTRO_FAILSAFE_MS.play});document.addEventListener("keydown",function(e){if(e.key==="Escape")skip()});document.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest("[data-intro-skip]"))skip()})}catch(e){d.removeAttribute("data-intro");d.removeAttribute("data-hero-enter")}})();`;
}

/**
 * El hero no tomó el control de su entrada: se quita la marca data-hero-enter y el
 * texto y la foto se asientan con CSS (mismo gesto que el script de arranque). Solo cliente.
 */
export function settleHeroEnter(): void {
  const html = document.documentElement;
  if (window.__alventoHeroActive || !html.hasAttribute("data-hero-enter")) return;
  html.removeAttribute("data-hero-enter");
  html.setAttribute("data-hero-late", "");
  window.setTimeout(() => html.removeAttribute("data-hero-late"), HERO_LATE_MS);
}

/** La intro avisa (una sola vez) que empieza la revelación. Lo llama solo la intro. */
export function announceIntroReveal(): void {
  if (window.__alventoIntroRevealed) return;
  window.__alventoIntroRevealed = true;
  window.dispatchEvent(new Event(INTRO_REVEAL_EVENT));
}

/**
 * Ejecuta `callback` cuando la portada queda a la vista: en el acto si no hay intro (o
 * ya se reveló), o al empezar la revelación. También si la intro termina por otra vía
 * (salto, red de seguridad) o, como último recurso, tras `timeout` ms. Devuelve la
 * función para cancelar la espera. Solo cliente.
 */
// 12 s: por encima de la revelación más tardía posible (la red de seguridad de la intro se
// vuelve a contar cuando arranca la coreografía, hasta 6.5 s después de montar).
export function whenIntroRevealed(callback: () => void, timeout = 12000): () => void {
  const html = document.documentElement;
  const waiting = () => {
    const mode = html.getAttribute("data-intro");
    return (mode === "play" || mode === "reduced") && !window.__alventoIntroRevealed;
  };

  if (!waiting()) {
    callback();
    return () => {};
  }

  let settled = false;
  let timer = 0;
  const observer = new MutationObserver(() => {
    if (!waiting()) fire();
  });

  function stop() {
    settled = true;
    observer.disconnect();
    window.removeEventListener(INTRO_REVEAL_EVENT, fire);
    window.clearTimeout(timer);
  }

  function fire() {
    if (settled) return;
    stop();
    callback();
  }

  window.addEventListener(INTRO_REVEAL_EVENT, fire);
  observer.observe(html, { attributes: true, attributeFilter: ["data-intro"] });
  timer = window.setTimeout(fire, timeout);
  return stop;
}

declare global {
  interface Window {
    __alventoIntroActive?: boolean;
    __alventoIntroTimer?: number;
    __alventoIntroDone?: () => void;
    /** La intro ya empezó a revelar la portada (o se saltó). */
    __alventoIntroRevealed?: boolean;
    /** El hero tomó el control de su entrada (el arranque ya no quita data-hero-enter). */
    __alventoHeroActive?: boolean;
  }
}
