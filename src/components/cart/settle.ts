/**
 * Ejecuta `done` una sola vez: al terminar la animación (pásalo como onComplete) o,
 * como red de seguridad, tras `ms` si los cuadros no avanzan (pestaña en segundo
 * plano, ahorro de energía). Así el estado nunca depende de que GSAP termine.
 */
export function settle(ms: number, done: () => void): () => void {
  let called = false;
  const timer = window.setTimeout(() => run(), ms);
  function run() {
    if (called) return;
    called = true;
    window.clearTimeout(timer);
    done();
  }
  return run;
}
