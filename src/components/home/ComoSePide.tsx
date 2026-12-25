"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Colgante, Ojillo } from "@/components/brand/Colgante";
import { usePendulo } from "@/components/brand/Colgante.pendulo";
import { Emblema } from "@/components/brand/Emblema";
import { alEntrar } from "@/components/community/entrada";
import { Recorte } from "@/components/garment/Recorte";
import { BagIcon, CheckIcon, WhatsAppIcon } from "@/components/ui/icons";
import { CARD_ENDPOINT } from "@/lib/checkout/card";
import { gsap, prefersReducedMotion, ScrollTrigger, useGSAP } from "@/lib/motion";
import { asset } from "@/lib/site";
import styles from "./ComoSePide.module.css";

/** El cobro con tarjeta se enciende solo el día que la tienda tenga su servicio de pagos. */
const TARJETA_ACTIVA = CARD_ENDPOINT !== "";

const STEPS = [
  { title: "Toca tu talla.", text: "La prenda se va sola a tu carrito.", pronto: false },
  { title: "Revisa tu carrito.", text: "Cambia cantidades o pon tu código.", pronto: false },
  { title: "Mándalo por WhatsApp.", text: "El mensaje ya va escrito. Ahí quedamos en el pago y la entrega.", pronto: false },
  { title: "O paga con tarjeta.", text: "La acercas al celular, sale la palomita y tu paquete vuela a tu casa.", pronto: !TARJETA_ACTIVA },
] as const;

const PAGO = 3;
/** Segundo en que la etiqueta queda de frente en cada paso, y cuándo vuelve a empezar. */
const STARTS = [0, 3.1, 6.2, 10.4] as const;
const TOTAL = 15.2;
/** Media vuelta: lo que tarda la etiqueta en quedar de canto. */
const HALF = 0.26;
/** Cuánto se queda el último cuadro de la película antes de volver a empezar. */
const PAUSA_FINAL = 5;

/** Película del pago con tarjeta (Blender). Sin ella, la cuenta la cuarta cara de la etiqueta. */
const PELICULA = {
  av1: asset("/media/video/pago-av1.mp4"),
  h264: asset("/media/video/pago.mp4"),
  inicio: asset("/media/video/pago-inicio.webp"),
  fin: asset("/media/video/pago-fin.webp"),
};

/** null: todavía lejos. "video": la película. "foto": su último cuadro. "nada": no llegó. */
type Medio = null | "video" | "foto" | "nada";

interface Mando {
  ir: (paso: number) => void;
  otraVez: () => void;
  /** Se acabó la película (o solo hay foto): espera y vuelve a empezar. */
  termino: () => void;
  /** No hay nada que enseñar: regresa la etiqueta y ella cuenta el pago. */
  sinPelicula: () => void;
}

/** Centro de un elemento dentro de la etiqueta, en %: así sirve en cualquier tamaño. */
function centerOf(el: HTMLElement, tag: HTMLElement) {
  return {
    left: `${(((el.offsetLeft + el.offsetWidth / 2) / tag.offsetWidth) * 100).toFixed(1)}%`,
    top: `${(((el.offsetTop + el.offsetHeight / 2) / tag.offsetHeight) * 100).toFixed(1)}%`,
  };
}

/**
 * Cómo se pide (#como-se-pide): la etiqueta de la prenda cuelga bajo una luz y se da la vuelta
 * en cada paso, mientras la lista marca en cuál va. En el cuarto, la etiqueta se va y entra la
 * película del pago con tarjeta. Se puede tocar cualquier paso (o la etiqueta) y, en celular,
 * deslizar. Es una demostración: no mueve el carrito de verdad.
 */
export function ComoSePide() {
  const rootRef = useRef<HTMLElement>(null);
  const hangRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fotoRef = useRef<HTMLImageElement>(null);
  const mando = useRef<Mando | null>(null);
  const desliza = useRef<{ x: number; y: number; t: number } | null>(null);
  const falta = useRef(false);
  const [step, setStep] = useState(0);
  const [medio, setMedio] = useState<Medio>(null);
  const [pelicula, setPelicula] = useState(false);
  const [fin, setFin] = useState(false);

  /**
   * Hay algo que enseñar en el escenario: el video (iPhone no lo baja hasta que se reproduce;
   * mientras, se ve su primer cuadro) o, si no se pudo, su último cuadro.
   */
  const hayPelicula = () => {
    if (falta.current) return false;
    const video = videoRef.current;
    if (video) return !video.error && video.networkState !== HTMLMediaElement.NETWORK_NO_SOURCE;
    const foto = fotoRef.current;
    return Boolean(foto?.complete && foto.naturalWidth > 0);
  };

  const ir = (paso: number) => {
    const destino = (paso + STEPS.length) % STEPS.length;
    if (mando.current) {
      mando.current.ir(destino);
      return;
    }
    // Movimiento reducido: cambia la cara y ya.
    setStep(destino);
    setPelicula(destino === PAGO && hayPelicula());
  };

  const pendulo = usePendulo(hangRef, tagRef, { gira: false, onToque: () => ir(step + 1) });

  // La película (o su cuadro final) se pide hasta que la sección está cerca.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const vigia = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        vigia.disconnect();
        setMedio(prefersReducedMotion() ? "foto" : "video");
      },
      { rootMargin: "500px" },
    );
    vigia.observe(root);
    return () => vigia.disconnect();
  }, []);

  useGSAP(
    () => {
      const root = rootRef.current;
      const tag = tagRef.current;
      if (!root || !tag) return;
      // En celular la lista se compacta: solo se lee el paso que va en la etiqueta.
      root.dataset.vivo = "";
      if (prefersReducedMotion()) return () => delete root.dataset.vivo;

      const q = (s: string) => root.querySelector<HTMLElement>(s)!;
      const dot = q("[data-dedo]");
      const size = q("[data-talla]");
      const bag = q("[data-bolsa]");
      const fly = q("[data-vuela]");
      const send = q("[data-enviar]");
      const total = q("[data-total]");
      const bubble = q("[data-globo]");
      const reply = q("[data-respuesta]");
      const ticks = q("[data-visto]");
      const card = q("[data-tarjeta]");
      const paid = q("[data-pagado]");
      const waves = gsap.utils.toArray<HTMLElement>("[data-onda]", root);
      const faces = ["1", "2", "3", "4"].map((n) => q(`[data-cara='${n}']`));
      const fills = gsap.utils.toArray<HTMLElement>("[data-avance]", root);

      let visible = false;
      let enPelicula = false;
      /** Se eligió el pago a mano: la película se queda en su último cuadro. */
      let elegido = false;
      let espera: gsap.core.Tween | null = null;
      let vuelta: gsap.core.Tween | null = null;

      const avance = (i: number, p: number) => {
        for (const el of fills) {
          const k = Number(el.dataset.avance);
          el.style.transform = `scaleX(${k < i ? 1 : k === i ? Math.min(1, Math.max(0, p)).toFixed(4) : 0})`;
        }
      };

      const tl = gsap.timeline({
        paused: true,
        repeat: -1,
        defaults: { ease: "alvento" },
        onUpdate: () => {
          if (enPelicula) return;
          const t = tl.time();
          let i = STARTS.length - 1;
          while (i > 0 && t < STARTS[i]!) i--;
          avance(i, (t - STARTS[i]!) / ((STARTS[i + 1] ?? TOTAL) - STARTS[i]!));
        },
      });

      // ── La película ────────────────────────────────────────────────────────
      const avancePelicula = () => {
        const video = videoRef.current;
        if (video?.duration) avance(PAGO, video.currentTime / video.duration);
      };
      const reproduce = () => {
        espera?.kill();
        setFin(false);
        const video = videoRef.current;
        if (!video) {
          termino();
          return;
        }
        video.currentTime = 0;
        // Ahorro de batería y similares pueden negar la reproducción: se queda el último cuadro.
        if (!visible) return;
        video.play().catch((e: unknown) => {
          if (e instanceof DOMException && e.name === "AbortError") return;
          setMedio("foto");
          termino();
        });
      };
      const entraPelicula = () => {
        enPelicula = true;
        tl.pause();
        setPelicula(true);
        gsap.ticker.add(avancePelicula);
        reproduce();
      };
      const salePelicula = () => {
        espera?.kill();
        if (!enPelicula) return;
        enPelicula = false;
        gsap.ticker.remove(avancePelicula);
        videoRef.current?.pause();
        setPelicula(false);
        setFin(false);
      };
      const termino = () => {
        if (!enPelicula) return;
        setFin(true);
        avance(PAGO, 1);
        if (elegido) return;
        espera = gsap.delayedCall(PAUSA_FINAL, () => {
          salePelicula();
          tl.play(0);
        });
        if (!visible) espera.pause();
      };

      // ── La etiqueta ────────────────────────────────────────────────────────
      /** Termina la vuelta con la cara nueva; la etiqueta se queda meciendo de su clavo. */
      const show = (i: 0 | 1 | 2 | 3) => {
        const at = STARTS[i];
        tl.call(
          () => {
            setStep(i);
            if (i === PAGO && hayPelicula()) {
              entraPelicula();
              return;
            }
            pendulo.current.empujar(i % 2 ? 30 : -30);
          },
          undefined,
          at + 0.01,
        )
          .set(faces, { autoAlpha: 0 }, at)
          .set(faces[i]!, { autoAlpha: 1 }, at)
          .fromTo(tag, { rotationY: -90 }, { rotationY: 0, duration: 0.85, immediateRender: false }, at);
      };
      const edge = (at: number) => tl.to(tag, { rotationY: 90, duration: HALF, ease: "power2.in" }, at - HALF);
      const tap = (at: number) =>
        tl.to(dot, { scale: 0.7, duration: 0.14, ease: "power2.in" }, at).to(dot, { scale: 1, duration: 0.3, ease: "back.out(3)" }, at + 0.14);
      const point = (el: HTMLElement, at: number) =>
        tl
          .fromTo(dot, { left: "78%", top: "104%", autoAlpha: 0 }, { ...centerOf(el, tag), autoAlpha: 1, duration: 0.85, ease: "power3.out", immediateRender: false }, at)
          .to(dot, { autoAlpha: 0, duration: 0.25, ease: "power1.out" }, at + 1.5);

      // 1 · Toca tu talla
      show(0);
      tl.set(size, { attr: { "data-on": "" } }, 0)
        .set(bag, { attr: { "data-lleno": "" } }, 0)
        .set(fly, { x: 0, y: 0, scale: 1, autoAlpha: 0 }, 0)
        .set([bubble, reply, ticks], { autoAlpha: 0 }, 0);
      point(size, 0.55);
      tap(1.4);
      tl.set(size, { attr: { "data-on": "true" } }, 1.52)
        .set(fly, { autoAlpha: 1 }, 1.56)
        .to(
          fly,
          {
            x: () => bag.offsetLeft + bag.offsetWidth / 2 - tag.offsetWidth / 2,
            y: () => bag.offsetTop + bag.offsetHeight / 2 - (fly.parentElement!.offsetTop + fly.parentElement!.offsetHeight / 2),
            scale: 0.1,
            duration: 0.7,
            ease: "power2.in",
          },
          1.56,
        )
        .set(fly, { autoAlpha: 0 }, 2.26)
        .set(bag, { attr: { "data-lleno": "true" } }, 2.25)
        .fromTo(bag, { scale: 1 }, { keyframes: { scale: [1, 1.3, 1] }, duration: 0.45, ease: "power2.out", immediateRender: false }, 2.25);
      edge(STARTS[1]);

      // 2 · Revisa tu carrito
      show(1);
      tl.fromTo(total, { yPercent: 70, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.5, immediateRender: false }, STARTS[1] + 0.5);
      point(send, STARTS[1] + 0.85);
      tap(STARTS[1] + 1.85);
      tl.to(send, { scale: 0.96, duration: 0.12, ease: "power2.in" }, STARTS[1] + 1.85).to(send, { scale: 1, duration: 0.3, ease: "back.out(2)" }, STARTS[1] + 1.98);
      edge(STARTS[2]);

      // 3 · Mándalo por WhatsApp
      show(2);
      tl.fromTo(
        bubble,
        { autoAlpha: 0, y: 26, scale: 0.92, transformOrigin: "100% 100%" },
        { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)", immediateRender: false },
        STARTS[2] + 0.45,
      )
        .to(ticks, { autoAlpha: 1, duration: 0.2 }, STARTS[2] + 1.15)
        .fromTo(
          reply,
          { autoAlpha: 0, y: 20, scale: 0.92, transformOrigin: "0% 100%" },
          { autoAlpha: 1, y: 0, scale: 1, duration: 0.55, ease: "back.out(1.5)", immediateRender: false },
          STARTS[2] + 1.7,
        );
      edge(STARTS[3]);

      // 4 · O paga con tarjeta (solo se ve si no llegó la película)
      const at = STARTS[3];
      show(3);
      tl.set([paid, ...waves], { autoAlpha: 0 }, at)
        .fromTo(card, { yPercent: 46, rotation: 9, autoAlpha: 0 }, { yPercent: 0, rotation: -5, autoAlpha: 1, duration: 0.9, ease: "alvento-wind", immediateRender: false }, at + 0.4)
        .to(card, { yPercent: -7, rotation: -2, duration: 0.42, ease: "power2.inOut" }, at + 1.5)
        .fromTo(waves, { autoAlpha: 0, scale: 0.7 }, { keyframes: { autoAlpha: [0, 1, 0], scale: [0.7, 1, 1.15] }, duration: 0.8, stagger: 0.12, ease: "power1.out", immediateRender: false }, at + 1.6)
        .fromTo(paid, { autoAlpha: 0, scale: 0.3, rotation: -120 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.8, ease: "back.out(1.7)", immediateRender: false }, at + 2.3)
        .to(card, { yPercent: 0, rotation: -5, duration: 0.7, ease: "alvento" }, at + 2.3);
      edge(TOTAL);

      // ── Mando ──────────────────────────────────────────────────────────────
      mando.current = {
        /** Termina de girar la cara que esté y sigue desde el paso que se tocó. */
        ir: (i) => {
          setStep(i);
          elegido = i === PAGO;
          tl.pause();
          vuelta?.kill();
          if (enPelicula) {
            if (i === PAGO) {
              reproduce();
              return;
            }
            salePelicula();
            gsap.set(tag, { rotationY: 90 });
            tl.play(STARTS[i]);
            return;
          }
          vuelta = gsap.to(tag, { rotationY: 90, duration: 0.22, ease: "power2.in", onComplete: () => void tl.play(STARTS[i]) });
        },
        otraVez: () => {
          elegido = true;
          reproduce();
        },
        termino,
        sinPelicula: () => {
          if (!enPelicula) return;
          salePelicula();
          tl.play(STARTS[PAGO]);
        },
      };

      const trigger = ScrollTrigger.create({
        trigger: root,
        start: "top 82%",
        end: "bottom 12%",
        onToggle: (self) => {
          visible = self.isActive;
          if (enPelicula) {
            const video = videoRef.current;
            if (!visible) video?.pause();
            else if (video && !video.ended) video.play().catch(() => {});
            espera?.paused(!visible);
          } else if (visible) tl.play();
          else tl.pause();
        },
      });

      // Entrada: el título y los pasos llegan uno tras otro (en celular, la lista completa).
      const celular = window.matchMedia("(max-width: 899px)").matches;
      const llegan = celular ? [q("h2"), q("ol")] : [q("h2"), ...gsap.utils.toArray<HTMLElement>("ol > li", root)];
      alEntrar(root, "top 74%", gsap.from(llegan, { y: 40, opacity: 0, duration: 1, ease: "alvento-wind", stagger: 0.09, clearProps: "transform,opacity", paused: true }));

      return () => {
        trigger.kill();
        espera?.kill();
        gsap.ticker.remove(avancePelicula);
        mando.current = null;
        delete root.dataset.vivo;
      };
    },
    { scope: rootRef },
  );

  /** Tampoco llegó el cuadro final: la cuarta cara de la etiqueta cuenta el pago. */
  const sinFoto = () => {
    falta.current = true;
    setMedio("nada");
    if (mando.current) mando.current.sinPelicula();
    else setPelicula(false);
  };

  // Deslizar con el dedo sobre el escenario cambia de paso, como en las historias.
  const onDown = (e: PointerEvent) => {
    desliza.current = e.pointerType === "touch" ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null;
  };
  const onUp = (e: PointerEvent) => {
    const d = desliza.current;
    desliza.current = null;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(e.clientY - d.y) * 1.2 || e.timeStamp - d.t > 900) return;
    ir(step + (dx < 0 ? 1 : -1));
  };

  return (
    <section ref={rootRef} id="como-se-pide" className={styles.section} aria-labelledby="pedir-title">
      <div className={`container ${styles.grid}`}>
        <div className={styles.copy}>
          <h2 id="pedir-title" className={`titulo ${styles.title}`}>
            Pides en tres toques.
          </h2>
          <ol className={styles.steps}>
            {STEPS.map((s, i) => (
              <li key={s.title} className={styles.step} data-active={step === i ? "" : undefined}>
                <button type="button" className={styles.stepBtn} aria-current={step === i ? "step" : undefined} onClick={() => ir(i)}>
                  <span className={styles.stepTitle}>
                    {s.title}
                    {s.pronto ? <span className={styles.pronto}>Muy pronto</span> : null}
                  </span>
                  <span className={styles.stepText}>{s.text}</span>
                </button>
                <span className={styles.linea} aria-hidden="true">
                  <i data-avance={i} />
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* En celular, como en las historias: una rayita por paso. */}
        <div className={styles.tramos} role="group" aria-label="Pasos para pedir">
          {STEPS.map((s, i) => (
            <button key={s.title} type="button" className={styles.tramo} data-active={step === i ? "" : undefined} aria-label={`Paso ${i + 1}: ${s.title}`} aria-current={step === i ? "step" : undefined} onClick={() => ir(i)}>
              <span>
                <i data-avance={i} />
              </span>
            </button>
          ))}
        </div>

        <div className={styles.stage} data-paso={step + 1} data-pelicula={pelicula ? "" : undefined} onPointerDown={onDown} onPointerUp={onUp} onPointerCancel={() => (desliza.current = null)}>
          <div className={styles.luz} aria-hidden="true" />
          <Emblema className={styles.mark} />

          <div className={styles.cuelga} aria-hidden="true">
            <div className={styles.hang} ref={hangRef}>
              <Colgante />
              <div ref={tagRef} className={styles.tag} data-testid="como-etiqueta">
                <Ojillo />
                {/* 1 · La prenda. S y XL van tachadas, como en la tienda cuando se agotan. */}
                <div className={`${styles.face} ${styles.shop}`} data-cara="1">
                  <div className={styles.bar}>
                    <span>Drop 001</span>
                    <span className={styles.bag} data-bolsa="">
                      <BagIcon />
                      <i />
                    </span>
                  </div>
                  <div className={styles.piece}>
                    <Recorte id="hoodie-gris-frente" sizes="(max-width: 899px) 300px, 480px" />
                    <span data-vuela="" className={styles.flyBox}>
                      <Recorte id="hoodie-gris-frente" sizes="(max-width: 899px) 300px, 480px" />
                    </span>
                  </div>
                  <p className={styles.pieceName}>
                    Hoodie <span>gris jaspe</span>
                  </p>
                  <div className={styles.sizes}>
                    <span data-agotada="">S</span>
                    <span data-talla="">M</span>
                    <span>L</span>
                    <span data-agotada="">XL</span>
                  </div>
                </div>

                {/* 2 · El carrito */}
                <div className={`${styles.face} ${styles.cart}`} data-cara="2">
                  <div className={styles.bar}>
                    <span>Tu carrito</span>
                    <span>1 pieza</span>
                  </div>
                  <div className={styles.line}>
                    <span className={styles.thumb}>
                      <Recorte id="hoodie-gris-frente" sizes="140px" />
                    </span>
                    <span>
                      <b>Hoodie</b>
                      <em>Gris jaspe, talla M</em>
                    </span>
                  </div>
                  <div className={styles.code}>
                    <span>Código de atleta</span>
                    <CheckIcon />
                  </div>
                  <div className={styles.sum}>
                    <span data-total="">Listo para enviar</span>
                  </div>
                  <span className={styles.send} data-enviar="">
                    <WhatsAppIcon /> Enviar pedido
                  </span>
                </div>

                {/* 3 · WhatsApp */}
                <div className={`${styles.face} ${styles.chat}`} data-cara="3">
                  <div className={styles.chatBox}>
                    <div className={styles.chatBar}>
                      <Emblema />
                      <span>
                        <b>ALVENTO</b>
                        <em>en línea</em>
                      </span>
                    </div>
                    <div className={styles.bubble} data-globo="">
                      Hola, ALVENTO 👋 Quiero hacer este pedido:
                      <br />
                      <b>Hoodie gris jaspe</b>, talla M
                      <span className={styles.ticks} data-visto="">
                        ✓✓
                      </span>
                    </div>
                    <div className={styles.reply} data-respuesta="">
                      ¡Va! Sí hay. ¿A qué ciudad te lo mandamos?
                    </div>
                  </div>
                </div>

                {/* 4 · Tarjeta: respaldo de la película */}
                <div className={`${styles.face} ${styles.pay}`} data-cara="4">
                  <div className={styles.bar}>
                    <span>Con tarjeta</span>
                    <span>{TARJETA_ACTIVA ? "" : "Muy pronto"}</span>
                  </div>
                  <div className={styles.lector}>
                    <span className={styles.onda} data-onda="" />
                    <span className={styles.onda} data-onda="" />
                    <span className={styles.pagado} data-pagado="">
                      <CheckIcon />
                    </span>
                  </div>
                  <div className={styles.tarjeta} data-tarjeta="">
                    <i />
                    <Emblema />
                  </div>
                </div>
                <span className={styles.finger} data-dedo="" />
              </div>
            </div>
          </div>

          <div className={styles.pelicula} data-testid="como-pelicula">
            <div className={styles.marco}>
              {medio === "video" ? (
                <video
                  ref={videoRef}
                  width={960}
                  height={1200}
                  muted
                  playsInline
                  preload="auto"
                  poster={PELICULA.inicio}
                  disablePictureInPicture
                  disableRemotePlayback
                  tabIndex={-1}
                  aria-hidden="true"
                  onEnded={() => mando.current?.termino()}
                >
                  <source src={PELICULA.av1} type='video/mp4; codecs="av01.0.08M.08"' />
                  <source
                    src={PELICULA.h264}
                    type="video/mp4"
                    onError={() => {
                      setMedio("foto");
                      mando.current?.termino();
                    }}
                  />
                </video>
              ) : null}
              {medio === "foto" ? (
                // Cuadro suelto de la película; no pasa por el pipeline de fotos.
                // eslint-disable-next-line @next/next/no-img-element
                <img ref={fotoRef} src={PELICULA.fin} alt="" width={960} height={1200} draggable={false} onError={sinFoto} />
              ) : null}
            </div>
            {pelicula && fin && medio === "video" ? (
              <button type="button" className={`btn btn--outline-light btn--sm ${styles.otraVez}`} onClick={() => mando.current?.otraVez()}>
                Verla otra vez
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
