import { gsap, ScrollTrigger } from "@/lib/motion";
import { cieloInicial, creaCielo } from "./cielo";

/** Pantallas de scroll que la escena se queda fija (el alto está en Vuelta.module.css). */
const TRAMO = { compu: 3.2, celular: 2.75 } as const;

/** Paradas del botón «Sigue bajando», en avance de la escena fija (0 → 1). */
const PARADAS = [0.14, 0.475, 0.745, 0.985];

/** La estrella bordada de la Sudadera Órbita, en % de cada foto de noche. */
const BORDADO = {
  compu: { x: 0.5394, y: 0.5704, w: 0.0848 },
  celular: { x: 0.3891, y: 0.5654, w: 0.1348 },
} as const;

/** Segundos sin bajar antes de que el aviso empiece a moverse solo. */
const QUIETO = 1.2;

/**
 * El guion de la escena. Todo cuelga de una sola línea de tiempo atada al scroll y medida en
 * pantallas: 0 = la escena asoma por abajo, 1 = queda fija, 1 + TRAMO = se suelta.
 * Por cuadro solo se mueven transform y opacity, y se pinta un lienzo (vuelta/cielo.ts).
 */
export function filma(root: HTMLElement, vertical: boolean): () => void {
  const q = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const qa = <T extends Element = HTMLElement>(s: string) => Array.from(root.querySelectorAll<T>(s));

  const P = vertical ? TRAMO.celular : TRAMO.compu;
  const U = (u: number) => 1 + u * P;
  const D = (d: number) => d * P;
  const FIN = 1 + P;

  root.dataset.vivo = "";

  const canvas = q<HTMLCanvasElement>("[data-cielo]");
  const cajaNoche = q("[data-caja-noche]");
  const cajaTarde = q("[data-caja-tarde]");
  const frame = q("[data-marco]");
  const cielo = creaCielo(canvas, vertical);
  const s = cieloInicial();

  // Medidas: se leen al montar y al cambiar el tamaño, nunca mientras se baja.
  const m = { z: 2, x: 0, y: 0, tope: 26, marco: 2, sobra: 0, alto: 1, orbita: 1 };
  const mide = () => {
    cielo.mide();
    const c = cielo.medida();
    const b = vertical ? BORDADO.celular : BORDADO.compu;
    const w = cajaNoche.offsetWidth;
    const h = cajaNoche.offsetHeight;
    m.z = c.ancho / (w * b.w);
    m.x = c.x - (cajaNoche.offsetLeft + w * b.x);
    m.y = c.y - (cajaNoche.offsetTop + h * b.y);
    m.tope = c.tope;
    m.marco = c.marco;
    m.alto = frame.offsetHeight;
    m.orbita = q("[data-sigue-orbita]").offsetWidth / 44;
    // Lo que la foto del atardecer se puede recorrer hacia arriba sin que se vea la orilla.
    m.sobra = Math.max(0, cajaTarde.offsetTop + cajaTarde.offsetHeight - m.alto);
  };
  mide();
  ScrollTrigger.addEventListener("refreshInit", mide);

  const camara = q("[data-camara]");
  const atras = { enel: q('[data-atras="enel"]'), drop: q('[data-atras="drop"]'), uno: q('[data-atras="uno"]') };
  const cortas = qa("[data-corta]");
  const letras = qa("[data-letra]");
  const espalda = q("[data-espalda]");
  const digitos = qa("[data-digito]");
  const volteos = qa("[data-voltea]");
  const sigue = q<HTMLButtonElement>("[data-sigue]");

  gsap.set(camara, { transformOrigin: vertical ? "38.91% 56.54%" : "53.94% 57.04%" });
  // Los que entran escalonados nacen ya escondidos.
  gsap.set([...cortas, ...letras, ...digitos, ...volteos], { autoAlpha: 0 });
  gsap.set([atras.enel, atras.drop, atras.uno, ...cortas, espalda, ...letras, ...digitos, ...volteos], { transformPerspective: vertical ? 900 : 1700 });

  // ── Aviso «Sigue bajando» ──────────────────────────────────────────────────
  const estrella = q<SVGSVGElement>("[data-sigue-estrella]");
  const arco = q<SVGPathElement>("[data-sigue-arco]");
  const eco = q("[data-sigue-eco]");
  const cuerpo = q("[data-sigue-cuerpo]");
  const ponX = gsap.quickSetter(estrella, "x", "px");
  const ponY = gsap.quickSetter(estrella, "y", "px");
  const ponR = gsap.quickSetter(estrella, "rotation", "deg");
  const avance = { p: 0 };
  const camina = () => {
    const a = -Math.PI / 2 + Math.PI * avance.p;
    ponX(Math.cos(a) * 10 * m.orbita);
    ponY(Math.sin(a) * 32 * m.orbita);
    ponR(avance.p * 540);
    arco.style.strokeDashoffset = String(1 - avance.p);
  };

  let pulso: gsap.core.Timeline | null = null;
  const late = () => {
    pulso?.kill();
    const a0 = -Math.PI / 2 + Math.PI * avance.p;
    const cae = { a: a0 };
    pulso = gsap
      .timeline({ repeat: -1, repeatDelay: 0.25 })
      .to(cuerpo, { y: 11, duration: 0.62, ease: "power2.inOut" }, 0)
      .to(cuerpo, { y: 0, duration: 0.86, ease: "power2.out" }, 0.62)
      .set(eco, { opacity: 0.95 }, 0)
      .to(cae, { a: Math.PI / 2, duration: 1.05, ease: "power2.in", onUpdate: () => gsap.set(eco, { x: Math.cos(cae.a) * 10 * m.orbita, y: Math.sin(cae.a) * 32 * m.orbita }) }, 0)
      .to(eco, { opacity: 0, duration: 0.32, ease: "power1.out" }, 0.86);
  };
  const espera = gsap.delayedCall(QUIETO, late).pause();
  const calma = () => {
    if (!pulso) return;
    pulso.kill();
    pulso = null;
    gsap.to(cuerpo, { y: 0, duration: 0.3, ease: "power2.out", overwrite: true });
    gsap.set(eco, { opacity: 0 });
  };

  // ── Línea de tiempo ────────────────────────────────────────────────────────
  let activa = false;
  const tl = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: {
      trigger: root,
      start: "top bottom",
      end: "bottom bottom",
      scrub: vertical ? 0.45 : 0.7,
      invalidateOnRefresh: true,
      onToggle: (self) => {
        activa = self.isActive;
        if (activa) espera.restart(true);
        else {
          espera.pause();
          calma();
        }
      },
      onUpdate: () => {
        calma();
        espera.restart(true);
      },
    },
  });

  // 1 · Atardecer. La cámara se acerca y baja hacia las espaldas.
  const cerca = vertical ? 1.15 : 1.18;
  const baja = () => -m.sobra * (vertical ? 0.2 : 0.24);
  // Fondo, gente y última luz se mueven igual: son la misma foto en capas.
  tl.fromTo([q("[data-tarde-fondo]"), q("[data-tarde-gente]"), q("[data-ocaso]")], { scale: 1, y: 0 }, { scale: cerca, y: baja, duration: U(0.35), ease: "power1.inOut" }, 0)
    .fromTo(q("[data-sol]"), { y: 0, scale: 1 }, { y: () => m.alto * 0.62, scale: 1.3, duration: U(0.3), ease: "power1.in" }, 0)
    .to(q("[data-sol]"), { opacity: 0, duration: D(0.12) }, U(0.17))
    // La orilla de arriba se funde con la página hasta que la escena llena la pantalla.
    .fromTo(q("[data-orilla-arriba]"), { opacity: 1 }, { opacity: 0.16, duration: 0.18 }, 0.97);

  tl.fromTo(atras.enel, { autoAlpha: 0, yPercent: 90, rotationX: -85 }, { autoAlpha: 1, yPercent: 0, rotationX: 0, duration: 0.34, ease: "power3.out" }, 0.5)
    .fromTo(atras.drop, { autoAlpha: 0, xPercent: -38, rotationY: 88, scaleX: 1.35 }, { autoAlpha: 1, xPercent: 0, rotationY: 0, scaleX: 1, duration: 0.5, ease: "power3.out" }, 0.55)
    .fromTo(atras.uno, { autoAlpha: 0, xPercent: 38, rotationY: -88, scaleX: 1.35 }, { autoAlpha: 1, xPercent: 0, rotationY: 0, scaleX: 1, duration: 0.5, ease: "power3.out" }, 0.68)
    // Siguen caminando despacio: así se nota que pasan por detrás de ellos.
    .fromTo(atras.drop, { x: 0 }, { x: () => m.alto * (vertical ? 0.02 : 0.07), duration: U(0.17) - 0.55 }, 0.55)
    .fromTo(atras.uno, { x: 0 }, { x: () => -m.alto * (vertical ? 0.02 : 0.07), duration: U(0.17) - 0.55 }, 0.55)
    // Suben junto con las cabezas, pero más despacio.
    .fromTo(vertical ? [atras.enel, atras.drop, atras.uno] : [atras.drop, atras.uno], { y: 0 }, { y: () => (vertical ? baja() * 0.4 : Math.max(baja() * 0.2, -m.alto * 0.01)), duration: U(0.3), ease: "power1.inOut" }, 0)
    .fromTo(cortas, { autoAlpha: 0, yPercent: 120, rotationX: -90 }, { autoAlpha: 1, yPercent: 0, rotationX: 0, duration: D(0.05), stagger: D(0.016), ease: "power3.out" }, U(0.0))
    .fromTo(letras, { autoAlpha: 0, yPercent: 46, rotationY: 95, rotation: 9 }, { autoAlpha: 1, yPercent: 0, rotationY: 0, rotation: 0, duration: D(0.055), stagger: D(0.0075), ease: "power3.out" }, U(0.035));

  // El viento nunca se detiene: polvo dorado en el sol y claro en el reflector.
  tl.to(s, { viento: 1.5, duration: FIN }, 0)
    .to(s, { polvo: 0.95, duration: 0.4 }, 0.35)
    .to(s, { polvo: 0, duration: D(0.08) }, U(0.2))
    .to(s, { dorado: 0, duration: 0.01 }, U(0.4))
    .to(s, { polvo: 0.75, duration: D(0.1) }, U(0.68));

  // 2 · Se va la luz y la frase también da la espalda: cada palabra se voltea y se apaga.
  const vuelta = D(0.105);
  const seVoltea = (el: Element, at: number, lado: 1 | -1, extra: gsap.TweenVars = {}) => {
    tl.to(el, { rotationY: 180 * lado, duration: vuelta, ease: "power2.inOut", ...extra }, U(at)).to(el, { autoAlpha: 0, duration: vuelta * 0.4, ease: "power1.in" }, U(at) + vuelta * 0.62);
  };
  seVoltea(atras.enel, 0.165, -1);
  seVoltea(atras.drop, 0.17, -1, { xPercent: -10 });
  seVoltea(atras.uno, 0.182, 1, { xPercent: 10 });
  cortas.forEach((el, i) => seVoltea(el, 0.185 + i * 0.009, 1));
  tl.to(espalda, { rotationY: -180, duration: D(0.13), ease: "power2.inOut" }, U(0.2))
    .to(espalda, { autoAlpha: 0, yPercent: 24, duration: D(0.045), ease: "power1.in" }, U(0.295))
    .to(q("[data-ocaso]"), { opacity: 1, duration: D(0.12), ease: "power1.inOut" }, U(0.155))
    .to(s, { noche: 1, duration: D(0.095), ease: "power1.inOut" }, U(0.255))
    .set(q("[data-tarde]"), { autoAlpha: 0 }, U(0.352));

  // 3 · En lo oscuro se prende una estrella. El cielo gira con ella y el emblema da la vuelta.
  tl.to(s, { estrella: 0.2, duration: D(0.04), ease: "back.out(3)" }, U(0.285))
    .to(s, { brillo: 1, duration: D(0.045), ease: "power2.out" }, U(0.285))
    .to(s, { estrella: 1, duration: D(0.095), ease: "power2.inOut" }, U(0.325))
    .to(s, { giro: 0, duration: D(0.135), ease: "power2.out" }, U(0.285))
    .to(s, { estelasLuz: 1, duration: D(0.1) }, U(0.3))
    .to(s, { estelas: 1, duration: D(0.32), ease: "power1.out" }, U(0.31))
    .to(s, { estelasGiro: 2.1, duration: D(0.42) }, U(0.28))
    .to(s, { orbita: 1, duration: D(0.13), ease: "power1.inOut" }, U(0.335))
    .to(s, { orbitaLuz: 0, duration: D(0.05) }, U(0.462))
    .to(s, { brillo: 0.55, duration: D(0.1) }, U(0.36))
    .to(s, { tres: 1, duration: D(0.018) }, U(0.42))
    .to(s, { vuelta: 40, duration: D(0.128), ease: "power1.inOut" }, U(0.424))
    .to(s, { tres: 0, duration: D(0.012) }, U(0.552))
    // La noche se asoma detrás del cielo cerrado y a tamaño normal: así el navegador la pinta una
    // sola vez y chica. Ya pintada se acerca al bordado, y al abrirse la ventana no hay tirón.
    .set(q("[data-noche]"), { autoAlpha: 1 }, U(0.36))
    .set(camara, { scale: () => m.z, x: () => m.x, y: () => m.y }, U(0.5));

  // 4 · La estrella se vuelve ventana: adentro está la de la Órbita, bordada en su pecho.
  const sombra = q("[data-sombra]");
  tl.set(s, { ventana: 1 }, U(0.566))
    .to(s, { filo: 1, duration: D(0.02) }, U(0.562))
    .to(s, { brillo: 0, duration: D(0.05) }, U(0.566))
    .to(s, { ventana: () => m.marco, ventanaGiro: -0.2, duration: D(0.078), ease: "power1.inOut" }, U(0.572))
    .to(s, { ventana: () => m.tope, ventanaGiro: -0.75, duration: D(0.075), ease: "power2.in" }, U(0.65))
    .to(s, { estelasLuz: 0, duration: D(0.07) }, U(0.64))
    .to(s, { filo: 0, duration: D(0.03) }, U(0.69))
    .fromTo(camara, { scale: () => m.z, x: () => m.x, y: () => m.y }, { scale: 1, x: 0, y: 0, duration: D(0.205), ease: "power2.inOut", immediateRender: false }, U(0.572))
    // Entra el reflector por la derecha y la sombra se recorre hasta salir del cuadro.
    .fromTo(sombra, { xPercent: 0, scaleX: 8, transformOrigin: "0% 50%" }, { xPercent: -808, scaleX: 8, duration: D(0.18), ease: "sine.inOut" }, U(0.576))
    .fromTo(q("[data-haz]"), { rotation: vertical ? -64 : -46, opacity: 0 }, { rotation: vertical ? -8 : 4, duration: D(0.2), ease: "sine.inOut" }, U(0.566))
    .to(q("[data-haz]"), { opacity: vertical ? 0.7 : 0.95, duration: D(0.05) }, U(0.572))
    .to(q("[data-haz]"), { opacity: vertical ? 0.3 : 0.42, duration: D(0.09) }, U(0.72))
    .fromTo(digitos, { autoAlpha: 0, rotationY: 150, yPercent: 22 }, { autoAlpha: 1, rotationY: 0, yPercent: 0, duration: D(0.11), stagger: { each: D(0.026), from: "end" }, ease: "power2.out" }, U(0.625))
    // La estrella bordada se queda prendida hasta que le llega el reflector.
    .to(qa("[data-bordado]"), { opacity: 0, duration: D(0.07) }, U(0.69))
    // La cámara nunca se detiene: sigue empujando despacio.
    .to(camara, { scale: 1.045, duration: D(0.222) }, U(0.778))
    .fromTo(q("[data-numero]"), { yPercent: 4 }, { yPercent: -1, duration: D(0.375) }, U(0.625));

  // 5 · La segunda frase entra de espaldas y se voltea hacia ti.
  tl.fromTo(q("[data-suelo]"), { opacity: 0 }, { opacity: 1, duration: D(0.09) }, U(0.735))
    .fromTo(volteos, { rotationY: (i: number) => (i % 2 ? 180 : -180), z: -260 }, { rotationY: 0, z: 0, duration: D(0.105), stagger: D(0.017), ease: "back.out(1.25)" }, U(0.755))
    .fromTo(volteos, { autoAlpha: 0 }, { autoAlpha: 1, duration: D(0.03), stagger: D(0.017) }, U(0.755));

  const titulo = q("#drop-002-title");
  tl.fromTo(titulo, { y: () => -m.alto * (vertical ? 0.052 : 0.03) }, { y: 0, duration: D(0.05), ease: "power2.inOut" }, U(0.915));

  // 6 · El aviso apunta a las piezas, se despide y en su lugar queda el botón.
  tl.fromTo(sigue, { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.14, ease: "power2.out" }, 0.2)
    .fromTo(avance, { p: 0 }, { p: 1, duration: U(0.905) - 0.2, onUpdate: camina }, 0.2)
    .to(q("[data-sigue-a]"), { yPercent: -110, opacity: 0, duration: D(0.022) }, U(0.876))
    .fromTo(q("[data-sigue-b]"), { yPercent: 110, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D(0.022) }, U(0.88))
    .to(sigue, { autoAlpha: 0, y: 26, duration: D(0.02), ease: "power1.in" }, U(0.92))
    .fromTo(q("[data-cta]"), { autoAlpha: 0, y: 46, rotationX: -80, transformPerspective: 700 }, { autoAlpha: 1, y: 0, rotationX: 0, duration: D(0.036), ease: "back.out(1.5)" }, U(0.932))
    .fromTo(q("[data-orilla-abajo]"), { opacity: 0 }, { opacity: 1, duration: D(0.07) }, U(0.93))
    .to({}, { duration: 0.001 }, FIN - 0.001);

  camina();

  // El lienzo se pinta en cada cuadro solo mientras hay cielo a la vista.
  let limpio = true;
  let cuadro = 0;
  const pinta = (tiempo: number) => {
    const conCielo = (s.noche > 0.001 || s.estrella > 0.001) && s.ventana < m.tope * 0.995;
    const hay = activa && (conCielo || s.polvo > 0.01);
    if (hay) {
      // Cuando solo queda el polvo basta con la mitad de los cuadros.
      if (!conCielo && !limpio && cuadro++ % 2) return;
      if (limpio) {
        canvas.style.visibility = "visible";
        limpio = false;
      }
      cielo.pinta(s, tiempo, !conCielo);
    } else if (!limpio) {
      canvas.style.visibility = "hidden";
      limpio = true;
    }
  };
  gsap.ticker.add(pinta);

  // Lo pesado (hoja del emblema y fotos) se pide y se decodifica dos pantallas y media antes.
  const antes = ScrollTrigger.create({
    trigger: root,
    start: "top bottom+=250%",
    once: true,
    onEnter: () => {
      cielo.carga();
      qa<HTMLImageElement>("img[data-capa]").forEach((img) => {
        img.fetchPriority = "high";
        img.loading = "eager";
        const decodifica = () => void img.decode?.().catch(() => undefined);
        if (img.complete) decodifica();
        else img.addEventListener("load", decodifica, { once: true });
      });
    },
  });

  // ── Tocar el aviso: baja suave hasta la siguiente parada ───────────────────
  let viaje: gsap.core.Tween | null = null;
  const suelta = () => {
    viaje?.kill();
    viaje = null;
  };
  const siguiente = () => {
    const st = tl.scrollTrigger;
    if (!st) return;
    const y = window.scrollY;
    const largo = st.end - st.start;
    const paradas = PARADAS.map((u) => st.start + (U(u) / FIN) * largo);
    const meta = paradas.find((p) => p > y + window.innerHeight * 0.12) ?? st.end + 2;
    const pos = { y };
    suelta();
    viaje = gsap.to(pos, {
      y: meta,
      duration: gsap.utils.clamp(0.9, 2.6, ((meta - y) / window.innerHeight) * 2.1),
      ease: "sine.inOut",
      onUpdate: () => window.scrollTo({ top: pos.y, behavior: "instant" }),
    });
  };
  sigue.addEventListener("click", siguiente);
  window.addEventListener("wheel", suelta, { passive: true });
  window.addEventListener("touchstart", suelta, { passive: true });

  return () => {
    gsap.ticker.remove(pinta);
    ScrollTrigger.removeEventListener("refreshInit", mide);
    antes.kill();
    suelta();
    espera.kill();
    pulso?.kill();
    cielo.suelta();
    sigue.removeEventListener("click", siguiente);
    window.removeEventListener("wheel", suelta);
    window.removeEventListener("touchstart", suelta);
    canvas.style.visibility = "";
    arco.style.strokeDashoffset = "";
    gsap.set([estrella, eco, cuerpo], { clearProps: "all" });
    delete root.dataset.vivo;
  };
}
