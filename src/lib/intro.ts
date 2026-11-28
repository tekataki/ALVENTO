/**
 * Arranque de la intro (se inserta inline en <head> y corre antes del primer cuadro).
 *
 * Reproduce la intro solo en el primer acceso a la portada de la sesión. Se omite con
 * un ancla (#coleccion, #carrito…) o en cualquier página interna. Marca la sesión al
 * empezar, así volver atrás desde la tienda no la repite.
 *
 * Salida segura: si el JavaScript de la página no toma el control a tiempo, la intro
 * se retira sola; Escape y "Saltar intro" funcionan incluso antes de hidratar.
 */
export const INTRO_SESSION_KEY = "alvento:intro";

export function introBootScript(basePath: string): string {
  const base = JSON.stringify(basePath);
  return `(function(){var d=document.documentElement;try{var b=${base},p=location.pathname;if(!(p===b+"/"||p===b||p===b+"/index.html"))return;if(location.hash)return;var s=sessionStorage;if(s.getItem("${INTRO_SESSION_KEY}")==="1")return;s.setItem("${INTRO_SESSION_KEY}","1");var r=matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-intro",r?"reduced":"play");var done=function(){var v=d.getAttribute("data-intro");if(v==="play"||v==="reduced")d.setAttribute("data-intro","done")};window.__alventoIntroDone=done;window.__alventoIntroTimer=setTimeout(function(){if(!window.__alventoIntroActive)done()},r?1400:4500);document.addEventListener("keydown",function(e){if(e.key==="Escape"&&!window.__alventoIntroActive)done()});document.addEventListener("click",function(e){var t=e.target;if(t&&t.closest&&t.closest("[data-intro-skip]")&&!window.__alventoIntroActive)done()})}catch(e){d.removeAttribute("data-intro")}})();`;
}

declare global {
  interface Window {
    __alventoIntroActive?: boolean;
    __alventoIntroTimer?: number;
    __alventoIntroDone?: () => void;
  }
}
