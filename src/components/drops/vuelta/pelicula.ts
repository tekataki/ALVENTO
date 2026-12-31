import { gsap } from "@/lib/motion";
import { animaLetras } from "./letras";
import { creaTelon, estadoInicial, type Telon } from "./telon";

/** Lo que dura la película, en segundos, y cuánto más rápido se regresa. */
const DURA = 7.9;
const REGRESO = 2.5;
/** Aquí se espera (con la estrella girando) si la foto de noche todavía no llega. */
const ESPERA = 4.1;
/** Milisegundos sin que nadie mueva la página para considerar que ya paró. */
const QUIETO = 150;

const tope = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/**
 * El guion de la escena y quién lo corre.
 *
 * La escena llega con el dedo (0 → 1 de `linea`: asoma por abajo hasta llenar la pantalla) y ahí
 * se queda fija. Con bajar tantito, la película corre SOLA hasta el final; con subir tantito, se
 * regresa sola. Nadie tiene que estar deslizando.
 *
 * El scroll nunca se secuestra: la página baja y sube normal. Como el cuadro está fijo, lo que
 * falte de recorrido se salta sin que se note cuando la película acaba, así el siguiente
 * movimiento ya pasa a lo que sigue. Si alguien va con prisa, la película se apura con él.
 *
 * Si el aparato no puede con el lienzo avisa con `seCayo` y se queda la foto fija.
 */
export function filma(root: HTMLElement, vertical: boolean, seCayo: (motivo: "no puede" | "sin memoria") => void): () => void {
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  const frame = q("[data-marco]");
  const canvas = q<HTMLCanvasElement>("[data-telon]");
  /** Se crea hasta que la escena está cerca: así no le quita nada a la entrada de la página. */
  let telon: Telon | null = null;
  root.dataset.vivo = "";
  root.dataset.escena = "inicio";

  const s = estadoInicial();
  const palabras = { a: animaLetras(q('[data-palabra="a"]')), b: animaLetras(q('[data-palabra="b"]')) };
  const vida = { a: 0, b: 0 };

  // ── Medidas ────────────────────────────────────────────────────────────────
  const m = { alto: 1, recorrido: 1 };
  const enEl = q("[data-en-el]");
  const mideTelon = () => telon?.mide({ cabeza: document.querySelector<HTMLElement>("[data-site-header]")?.offsetHeight ?? 64, margen: enEl.offsetLeft });
  const mide = () => {
    m.alto = frame.offsetHeight;
    m.recorrido = Math.max(1, root.offsetHeight - m.alto);
    mideTelon();
    palabras.a.mide();
    palabras.b.mide();
  };
  mide();
  const vigiaTam = new ResizeObserver(mide);
  vigiaTam.observe(frame);
  document.fonts?.ready.then(mide).catch(() => undefined);

  // ── Guion ──────────────────────────────────────────────────────────────────
  const cortas = qa("[data-corta]");
  const letrasA = qa('[data-palabra="a"] [data-letra]');
  const letrasB = qa('[data-palabra="b"] [data-letra]');
  const renglon = qa("[data-renglon]");
  const cta = q("[data-cta]");
  const persp = vertical ? 700 : 1300;
  gsap.set([enEl, ...cortas, ...letrasA, ...letrasB, ...renglon, cta], { autoAlpha: 0 });

  const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
  /** Segundo `f` de la película (el primero de la línea es la escena llegando). */
  const F = (f: number) => 1 + f;

  // Llega: el cuadro sube, el sol se mueve y "Drop 001" entra por detrás de ellos.
  tl.to(s, { empuje: 1, duration: F(3.4), ease: "sine.inOut" }, 0)
    .to(s, { solY: 0.5, duration: F(2.5), ease: "sine.in" }, 0)
    .to(s, { rafaga: 0.5, duration: F(2.2) }, 0)
    .to(s, { polvo: 0.85, duration: 0.5 }, 0.3)
    .to(s, { orillaA: 0.2, duration: 0.22 }, 0.8)
    .to(s, { pisoA: 1, duration: 0.5 }, 0.4)
    .to(s, { dropA: 1, duration: 0.24 }, 0.42)
    .to(s, { dropX: 0, duration: 0.56, ease: "power3.out" }, 0.42)
    .to(s, { unoA: 1, duration: 0.24 }, 0.5)
    .to(s, { unoX: 0, duration: 0.5, ease: "power3.out" }, 0.5)
    // Siguen caminando despacio: así se nota que pasan por detrás.
    .to(s, { dropX: vertical ? 0.02 : 0.035, duration: 2.2 }, 1)
    .to(s, { unoX: vertical ? -0.01 : -0.035, duration: 2.2 }, 1)
    .fromTo(enEl, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.3, ease: "power2.out" }, 0.62);

  // 1 · "te dimos la espalda."
  tl.fromTo(cortas, { autoAlpha: 0, yPercent: 90 }, { autoAlpha: 1, yPercent: 0, duration: 0.6, stagger: 0.07, ease: "power3.out" }, F(0.02))
    .fromTo(
      letrasA,
      { autoAlpha: 0, yPercent: 42, rotationX: -78, scale: 0.86, transformPerspective: persp, transformOrigin: "50% 100%" },
      { autoAlpha: 1, yPercent: 0, rotationX: 0, scale: 1, duration: 0.85, stagger: 0.05, ease: "back.out(1.5)" },
      F(0.18),
    )
    .to(vida, { a: 1, duration: 0.6 }, F(0.9));

  // 2 · Se va el sol y el viento se lleva las palabras.
  tl.to(s, { ocaso: 1, duration: 1.05, ease: "sine.inOut" }, F(1.75))
    .to(s, { sol: 0, duration: 0.9, ease: "sine.in" }, F(1.9))
    .to(s, { rafaga: 2.6, duration: 1.5, ease: "power2.in" }, F(1.9))
    .to(s, { viento: 1.15, duration: 1.05, ease: "power1.in" }, F(2.2))
    .to(vida, { a: 0, duration: 0.25 }, F(2.25));
  const vuela = (el: Element, i: number, at: number) => {
    // Distinto en cada letra, pero siempre igual: la película también corre para atrás.
    const azar = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    tl.to(el, { x: () => m.alto * (0.24 + 0.2 * azar), y: () => -m.alto * (0.05 + 0.16 * azar), rotation: 16 + 46 * azar, rotationY: 40 + 40 * azar, duration: 0.8, ease: "power2.in" }, at).to(el, { autoAlpha: 0, duration: 0.42, ease: "power1.in" }, at + 0.34);
  };
  // Primero se sueltan las de la derecha: así ninguna le pasa por encima a otra.
  vuela(enEl, 11, F(2.25));
  cortas.forEach((el, i) => vuela(el, i + 12, F(2.22 + (cortas.length - 1 - i) * 0.07)));
  letrasA.forEach((el, i) => vuela(el, i, F(2.26 + (letrasA.length - 1 - i) * 0.055)));

  // 3 · En lo oscuro se prende la estrella y se presenta girando.
  tl.to(s, { noche: 1, duration: 0.75, ease: "sine.inOut" }, F(2.62))
    .to(s, { pisoA: 0, duration: 0.4 }, F(2.9))
    .set(s, { amplio: 1 }, F(3.42))
    .to(s, { brillo: 1, duration: 0.5, ease: "power2.out" }, F(2.85))
    .to(s, { destello: 1, duration: 0.3, ease: "power2.out" }, F(2.85))
    .to(s, { destello: 0.25, duration: 0.8, ease: "sine.inOut" }, F(3.15))
    .to(s, { estrella: 1, duration: 0.2 }, F(3.0))
    .to(s, { tam: 1, duration: 0.95, ease: "back.out(1.35)" }, F(3.0))
    .fromTo(s, { angulo: -Math.PI * 3.1 }, { angulo: 0, duration: 1.55, ease: "power2.out" }, F(2.95))
    .to(s, { estelas: 0.9, duration: 0.5 }, F(3.0))
    .to(s, { largo: 1, duration: 1.7, ease: "power2.out" }, F(3.0))
    .to(s, { polvo: 0.35, duration: 0.6 }, F(2.8));

  // 4 · Su luz los alcanza: ahí siguen, de espaldas. Y uno por uno se voltean.
  const giros = { h0: 0, h1: 0, h2: 0, h3: 0 };
  tl.to(s, { destello: 1.15, brillo: 1.25, duration: 0.22, ease: "power2.in" }, F(4.28))
    .to(s, { destello: 0.2, brillo: 0.7, duration: 0.5, ease: "power2.out" }, F(4.5))
    .to(s, { onda: 1.75, duration: 0.8, ease: "power1.out" }, F(4.42))
    .to(s, { fuga: 1, duration: 0.35 }, F(4.6))
    .to(s, { polvo: 0.8, duration: 0.6 }, F(4.6));
  (Object.keys(giros) as (keyof typeof giros)[]).forEach((h, i) => {
    tl.to(s, { [h]: 1, duration: 1.2, ease: "back.inOut(1.1)" }, F(4.62 + i * 0.2));
  });
  // La estrella vuela al pecho de la sudadera y ahí se queda bordada.
  tl.to(s, { vuelo: 1, duration: 1.05, ease: "power2.inOut" }, F(4.84))
    .to(s, { brillo: 0.35, duration: 0.6 }, F(5.0))
    .to(s, { estrella: 0, duration: 0.22, ease: "power1.in" }, F(5.78))
    .to(s, { brillo: 0, duration: 0.35 }, F(5.72))
    .to(s, { pecho: 0.8, duration: 0.2, ease: "power2.out" }, F(5.76))
    .to(s, { pecho: 0, duration: 0.9, ease: "sine.out" }, F(5.96))
    .to(s, { fuga: 0, duration: 0.4 }, F(6.2));

  // 5 · Entra el reflector, la cámara se aleja y aparece el 002.
  tl.to(s, { luz: 1, duration: 1.55, ease: "sine.inOut" }, F(4.95))
    .to(s, { haz: 1, duration: 0.7, ease: "sine.out" }, F(5.2))
    .to(s, { haz: 0.6, duration: 1.4, ease: "sine.inOut" }, F(6.1))
    .to(s, { zoom: 0, duration: 1.7, ease: "power2.inOut" }, F(5.6))
    .to(s, { deriva: 1, duration: 1.4, ease: "sine.out" }, F(6.5))
    .to(s, { d2: 1, duration: 0.85, ease: "power3.out" }, F(6.18))
    .to(s, { d1: 1, duration: 0.85, ease: "power3.out" }, F(6.32))
    .to(s, { d0: 1, duration: 0.85, ease: "power3.out" }, F(6.46))
    .to(s, { pisoB: 1, duration: 0.6 }, F(6.15))
    .to(s, { orillaB: 1, duration: 0.6 }, F(6.8))
    .to(s, { polvo: 0.7, rafaga: 3.1, duration: 1.4, ease: "sine.out" }, F(6.2));

  // 6 · "En el 002 nos volteamos." Cada letra llega de canto y te da la cara.
  tl.fromTo(renglon, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.5, stagger: 0.06, ease: "power3.out" }, F(6.32))
    .fromTo(
      letrasB,
      { autoAlpha: 0, rotationY: -88, xPercent: -22, scale: 0.9, transformPerspective: persp, transformOrigin: "50% 60%" },
      { autoAlpha: 1, rotationY: 0, xPercent: 0, scale: 1, duration: 0.8, stagger: 0.052, ease: "back.out(1.7)" },
      F(6.44),
    )
    .to(vida, { b: 1, duration: 0.4 }, F(7.3))
    .fromTo(cta, { autoAlpha: 0, y: 26 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: "back.out(1.6)" }, F(7.35))
    .to({}, { duration: 0.001 }, F(DURA) - 0.001);

  // ── Quién la corre ─────────────────────────────────────────────────────────
  let llega = 0;
  /** Segundo de la película y a qué velocidad va. */
  let f = 0;
  let vel = 0;
  let meta: 0 | 1 = 0;
  let giraDeMas = 0;
  let cerca = false;
  let visto = false;
  let yAntes = window.scrollY;
  let sentido = 0;
  let empujon = 0;
  let movido = 0;
  let dedos = 0;
  /** Lo último que movimos nosotros: ese scroll no es de la persona. */
  let nuestro: number | null = null;
  let viaje: gsap.core.Tween | null = null;

  const caja = () => root.getBoundingClientRect();
  const lleva = (y: number) => {
    nuestro = Math.round(y);
    window.scrollTo({ top: y, behavior: "instant" });
    yAntes = window.scrollY;
  };
  const suelta = () => {
    viaje?.kill();
    viaje = null;
  };
  /** Acomoda la página suave hasta `y`. Se cancela con cualquier toque. */
  const acomoda = (y: number, dura: number, alLlegar?: () => void) => {
    suelta();
    const pos = { y: window.scrollY };
    viaje = gsap.to(pos, {
      y,
      duration: dura,
      ease: "power2.inOut",
      onUpdate: () => lleva(pos.y),
      onComplete: () => {
        viaje = null;
        alLlegar?.();
      },
    });
  };

  const alMoverPagina = () => {
    const y = window.scrollY;
    if (nuestro !== null && Math.abs(y - nuestro) < 2) {
      nuestro = null;
      yAntes = y;
      return;
    }
    const d = y - yAntes;
    yAntes = y;
    if (!d) return;
    // No fuimos nosotros: la barra de desplazamiento, un enlace, buscar en la página. Manda la persona.
    suelta();
    movido = performance.now();
    // Un temblor del dedo no cuenta como cambio de idea.
    empujon = Math.sign(d) === Math.sign(empujon) ? empujon + d : d;
    if (Math.abs(empujon) > 5) sentido = Math.sign(empujon);
  };
  const alRodar = () => {
    movido = performance.now();
    suelta();
  };
  const alTocar = (e: TouchEvent) => {
    dedos = e.touches.length;
    movido = performance.now();
    if (dedos) suelta();
  };

  const puntero = { x: 0, y: 0, k: 0 };
  const mira = { x: 0, y: 0, k: 0 };
  const alApuntar = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const r = frame.getBoundingClientRect();
    mira.x = tope(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    mira.y = tope(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    mira.k = e.clientY > r.top && e.clientY < r.bottom ? 1 : 0;
  };

  const marca = (estado: "inicio" | "corre" | "fin") => {
    if (root.dataset.escena !== estado) root.dataset.escena = estado;
  };

  /** Solo en desarrollo: detiene la escena en un segundo exacto para revisarla. */
  let congelada: number | null = null;
  if (process.env.NODE_ENV !== "production") Object.assign(root, { congela: (t: number | null) => (congelada = t) });

  let par = false;
  const cuadro = (t: number, ms: number) => {
    const dt = Math.min(ms, 80) / 1000;
    const r = caja();
    const ahora = performance.now();
    const quieto = !dedos && ahora - movido > QUIETO;
    const asoma = r.top < m.alto && r.bottom > 0;
    const llegaMeta = tope(1 - r.top / m.alto, 0, 1);
    const paso = tope(-r.top / m.recorrido, 0, 1);

    if (!asoma) {
      // Fuera de la vista queda lista para como la van a encontrar.
      suelta();
      f = r.top > 0 ? 0 : DURA;
      vel = 0;
      meta = r.top > 0 ? 0 : 1;
      llega = llegaMeta;
      if (visto) {
        visto = false;
        tl.time(llega + f);
        marca(meta ? "fin" : "inicio");
      }
      return;
    }
    if (!visto) {
      visto = true;
      llega = llegaMeta;
    }
    // La llegada sigue al dedo, un poco suavizada.
    llega += (llegaMeta - llega) * (1 - Math.exp(-dt * 14));
    if (Math.abs(llegaMeta - llega) < 0.0006) llega = llegaMeta;

    // ¿Para dónde va la película?
    const fija = r.top <= 1 && r.bottom >= m.alto - 1;
    if (sentido > 0 && llegaMeta > 0.985) meta = 1;
    else if (sentido < 0 && paso < 0.985 && r.bottom >= m.alto - 1) meta = 0;

    if (quieto && !viaje) {
      const y0 = window.scrollY + r.top;
      if (meta === 0 && f <= 0 && sentido > 0 && llegaMeta > 0.62 && llegaMeta <= 0.985) {
        // Ya casi llena la pantalla: se termina de acomodar sola y arranca.
        acomoda(y0, 0.35 + (1 - llegaMeta) * 0.9, () => (meta = 1));
      } else if (f >= DURA && sentido < 0 && !fija && r.bottom < m.alto && r.bottom > m.alto * 0.62) {
        // De regreso, lo mismo: se acomoda y se rebobina.
        acomoda(y0 + m.recorrido - 2, 0.35 + (1 - r.bottom / m.alto) * 0.9, () => (meta = 0));
      } else if (f >= DURA && meta === 1 && fija && paso < 0.999) {
        // Acabó: el recorrido que sobra se salta. El cuadro está fijo, no se nota.
        lleva(y0 + m.recorrido);
        sentido = 0;
      } else if (f <= 0 && meta === 0 && fija && paso > 0.001) {
        lleva(y0);
        sentido = 0;
      }
    }

    // Velocidad: la suya, o la de quien trae prisa.
    const van = f / DURA;
    let quiere = meta ? 1 : -REGRESO;
    quiere *= 1 + 7 * Math.max(0, (meta ? paso - van : van - paso) - 0.3);
    if (meta && !fija && r.bottom < m.alto) quiere = Math.max(quiere, (DURA - f) / 0.45 + 1);
    if (!meta && llegaMeta < 0.97) quiere = Math.min(quiere, -f / 0.4 - 1);
    vel += (quiere - vel) * (1 - Math.exp(-dt * 8));
    f = tope(f + vel * dt, 0, DURA);
    if ((f === 0 && vel < 0) || (f === DURA && vel > 0)) vel = 0;
    // Sin la foto de noche no hay a quién enseñar: la estrella sigue girando hasta que llegue.
    if (!telon?.hay.noche && f > ESPERA) {
      f = ESPERA;
      giraDeMas += dt * 2.6;
    } else if (giraDeMas) {
      const vuelta = Math.ceil(giraDeMas / (Math.PI * 2)) * Math.PI * 2;
      giraDeMas = vuelta - giraDeMas < 0.02 ? 0 : giraDeMas + Math.max(0.02, (vuelta - giraDeMas) * (1 - Math.exp(-dt * 6)));
    }
    marca(f <= 0 ? "inicio" : f >= DURA ? "fin" : "corre");

    tl.time(congelada ?? llega + f);
    palabras.a.mueve(t, dt, vida.a);
    palabras.b.mueve(t, dt, vida.b);

    const k = 1 - Math.exp(-dt * 5);
    puntero.x += (mira.x - puntero.x) * k;
    puntero.y += (mira.y - puntero.y) * k;
    puntero.k += (mira.k - puntero.k) * k;
    // En reposo, en celular, basta con la mitad de los cuadros: cuida la batería.
    par = !par;
    if (!telon || (vertical && par && !dedos && quieto && (f <= 0 || f >= DURA))) return;
    const angulo = s.angulo;
    s.angulo += giraDeMas;
    telon.pinta(s, t, puntero);
    s.angulo = angulo;
    telon.ritmo(ms);
  };

  // Las fotos se piden dos pantallas y media antes; se pinta solo cuando ya casi se ve.
  const pide = new IntersectionObserver(
    ([e]) => {
      if (!e?.isIntersecting) return;
      pide.disconnect();
      telon = creaTelon(canvas, vertical, () => seCayo("sin memoria"));
      if (!telon) {
        seCayo("no puede");
        return;
      }
      mideTelon();
      // Sin una foto se sigue con lo que haya; sin lienzo, no.
      telon.carga().catch(() => {
        if (telon && !telon.hay.programa) seCayo("no puede");
      });
    },
    { rootMargin: "250% 0px" },
  );
  pide.observe(root);
  const ronda = new IntersectionObserver(
    ([e]) => {
      const si = Boolean(e?.isIntersecting);
      if (si === cerca) return;
      cerca = si;
      if (si) {
        yAntes = window.scrollY;
        gsap.ticker.add(cuadro);
      } else {
        gsap.ticker.remove(cuadro);
        suelta();
        cuadro(gsap.ticker.time, 16);
      }
    },
    { rootMargin: "40% 0px" },
  );
  ronda.observe(root);

  // Quien llega a media página (recargó, dio atrás) la encuentra ya terminada.
  if (caja().top < -m.recorrido * 0.5) {
    f = DURA;
    meta = 1;
  }
  tl.time(1 + f).time(tope(1 - caja().top / m.alto, 0, 1) + f);
  marca(f ? "fin" : "inicio");

  // ── "Sigue bajando": un toque la arranca ───────────────────────────────────
  const sigue = q<HTMLButtonElement>("[data-sigue]");
  const alPedir = () => {
    const y0 = window.scrollY + caja().top;
    if (window.scrollY >= y0 - 1) meta = 1;
    else acomoda(y0, tope((y0 - window.scrollY) / m.alto, 0.4, 1) * 1.1, () => (meta = 1));
    sentido = 1;
  };
  sigue.addEventListener("click", alPedir);

  window.addEventListener("scroll", alMoverPagina, { passive: true });
  window.addEventListener("wheel", alRodar, { passive: true });
  window.addEventListener("pointerdown", alRodar, { passive: true });
  window.addEventListener("keydown", alRodar);
  window.addEventListener("touchstart", alTocar, { passive: true });
  window.addEventListener("touchmove", alTocar, { passive: true });
  window.addEventListener("touchend", alTocar, { passive: true });
  window.addEventListener("touchcancel", alTocar, { passive: true });
  window.addEventListener("pointermove", alApuntar, { passive: true });

  return () => {
    gsap.ticker.remove(cuadro);
    suelta();
    pide.disconnect();
    ronda.disconnect();
    vigiaTam.disconnect();
    sigue.removeEventListener("click", alPedir);
    window.removeEventListener("scroll", alMoverPagina);
    window.removeEventListener("wheel", alRodar);
    window.removeEventListener("pointerdown", alRodar);
    window.removeEventListener("keydown", alRodar);
    window.removeEventListener("touchstart", alTocar);
    window.removeEventListener("touchmove", alTocar);
    window.removeEventListener("touchend", alTocar);
    window.removeEventListener("touchcancel", alTocar);
    window.removeEventListener("pointermove", alApuntar);
    palabras.a.suelta();
    palabras.b.suelta();
    telon?.suelta();
    telon = null;
    tl.kill();
    delete root.dataset.vivo;
    delete root.dataset.escena;
  };
}
