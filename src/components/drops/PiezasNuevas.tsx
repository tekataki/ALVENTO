"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { Giro, type GiroHandle } from "@/components/giro/Giro";
import { useAlFrente } from "@/components/giro/useAlFrente";
import { Photo } from "@/components/Photo";
import { useStore } from "@/components/store/StoreProvider";
import { ArrowIcon, WhatsAppIcon } from "@/components/ui/icons";
import { seleccion } from "@/data/story";
import { dropOf, publishedProducts } from "@/lib/catalog/queries";
import type { Drop, Product, ProductColor } from "@/lib/catalog/types";
import { whatsappLink } from "@/lib/checkout/whatsapp";
import { getGiro, giroId } from "@/lib/giros";
import { FINE_POINTER, gsap, MOTION_OK, prefersReducedMotion, useGSAP, visibles } from "@/lib/motion";
import { productHref } from "@/lib/routes";
import { asset } from "@/lib/site";
import styles from "./PiezasNuevas.module.css";

interface Personaje {
  product: Product;
  color: ProductColor;
  corto: string;
  confirmada: boolean;
  /** Id de la persona con fotos de frente y espalda ("persona-orbita"). */
  persona: string;
  casa: "front" | "back";
}

const SIZES = "(max-width: 767px) 60vw, 22vw";

/** El nombre de la pieza, pintado en la pared. Sus letras entran rodando. */
function Nombre({ texto }: { texto: string }) {
  return (
    <p className={styles.nombre}>
      <span key={texto}>
        {Array.from(texto).map((letra, i) => (
          <span key={i} style={{ animationDelay: `${i * 0.035}s` }}>
            {letra}
          </span>
        ))}
      </span>
    </p>
  );
}

/**
 * "¿Cuál sale primero?" (#piezas-002): se elige como en un videojuego. Los cuatro esperan en la
 * oscuridad; al que tocas (o al que le pasas el mouse) se le prende la luz, sale su nombre atrás
 * y se da la vuelta. Su botón aparece justo abajo de él: se baja derecho, sin pasar por encima de
 * los demás. En celular hay uno al frente y se cambia con las caritas de abajo.
 */
export function PiezasNuevas({ drop }: { drop: Drop }) {
  const { catalog } = useStore();
  const rootRef = useRef<HTMLElement>(null);
  const luzRef = useRef<HTMLDivElement>(null);
  const letrasRef = useRef<HTMLDivElement>(null);
  const giros = useRef<Array<GiroHandle | null>>([]);
  const [activa, setActiva] = useState(0);
  const [usada, setUsada] = useState(false);
  const alFrente = useAlFrente(rootRef, "[data-persona]", activa);

  const gente: Personaje[] = publishedProducts(catalog)
    .filter((p) => p.dropId === drop.id && p.colors[0]?.cutout)
    .map((product) => {
      const color = product.colors[0]!;
      const info = seleccion.piezas[product.slug];
      return {
        product,
        color,
        corto: info?.corto ?? product.name,
        confirmada: info?.estado === "confirmada",
        persona: `persona-${giroId(color.cutout!.front)}`,
        casa: color.images[0] === color.cutout!.back ? "back" : "front",
      };
    });

  const { context } = useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const root = rootRef.current;
        if (!root) return;
        gsap.from(visibles("[data-persona]", root), {
          yPercent: 12,
          opacity: 0,
          duration: 1.2,
          stagger: 0.1,
          ease: "alvento",
          clearProps: "transform,opacity",
          scrollTrigger: { trigger: root.querySelector("[data-tablado]"), start: "top 70%", once: true },
        });
      });
      return () => mm.revert();
    },
    { scope: rootRef },
  );

  /** La luz camina hasta quien elegiste y el nombre de atrás rueda. */
  const alumbrar = (i: number) => {
    const root = rootRef.current;
    const luz = luzRef.current;
    const letras = letrasRef.current;
    const li = root?.querySelectorAll<HTMLElement>("[data-persona]")[i];
    // En celular quien sigue todavía no pasa al frente; ahí la luz siempre está al centro.
    if (!root || !luz || !letras || !li?.offsetParent) return;
    const x = li.offsetLeft + li.offsetWidth / 2 - (li.offsetParent as HTMLElement).clientWidth / 2;
    context.add(() => {
      const quieto = prefersReducedMotion();
      // El nombre está pintado en la pared: la luz se mueve y él no.
      gsap.to(luz, { x, duration: quieto ? 0 : 0.9, ease: "alvento", overwrite: "auto" });
      if (letras.offsetParent) gsap.to(letras, { x: -x, duration: quieto ? 0 : 0.9, ease: "alvento", overwrite: "auto" });
    });
  };

  // La luz arranca sobre la primera pieza (en compu; en celular siempre está al centro).
  useEffect(() => {
    const root = rootRef.current;
    const luz = luzRef.current;
    const letras = letrasRef.current;
    if (!root || !luz || !letras) return;
    const acomodar = () => {
      const li = root.querySelector<HTMLElement>("[data-persona][data-activa]");
      if (!li?.offsetParent) return;
      const x = li.offsetLeft + li.offsetWidth / 2 - (li.offsetParent as HTMLElement).clientWidth / 2;
      gsap.set(luz, { x });
      if (letras.offsetParent) gsap.set(letras, { x: -x });
    };
    acomodar();
    window.addEventListener("resize", acomodar);
    return () => window.removeEventListener("resize", acomodar);
  }, []);

  const elegir = (i: number, vuelta = true) => {
    const nueva = i !== activa;
    if (nueva) {
      setActiva(i);
      window.requestAnimationFrame(() => alumbrar(i));
    }
    // Quien pasa al frente da una vuelta y termina del lado del diseño; si ya estaba, se voltea.
    if (vuelta) window.requestAnimationFrame(() => (nueva ? giros.current[i]?.spin(gente[i]?.casa) : giros.current[i]?.turn()));
  };

  const alPasar = (i: number) => (e: ReactPointerEvent) => {
    if (e.pointerType === "mouse" && window.matchMedia(FINE_POINTER).matches) elegir(i, false);
  };

  if (!gente.length) return null;
  const g = gente[activa] ?? gente[0]!;
  const { phone, status } = catalog.settings.whatsapp;
  const voto = status === "confirmed" ? whatsappLink(phone, `Hola, ALVENTO 👋 Voto por ${/^(hoodie|pants)/i.test(g.product.name) ? "el" : "la"} ${g.product.name} para el ${dropOf(catalog, g.product)?.code ?? "próximo drop"}.`) : null;

  return (
    <section ref={rootRef} id="piezas-002" className={styles.section} aria-labelledby="piezas-title">
      <header className={`container ${styles.head}`}>
        <h2 id="piezas-title" className="titulo">
          {seleccion.title}
        </h2>
        <p className={styles.lead}>{seleccion.lead}</p>
      </header>

      <div className={styles.tablado} data-tablado="">
        <div ref={luzRef} className={styles.luz} aria-hidden="true">
          <picture>
            <source type="image/avif" srcSet={asset("/media/luz/tarde-alta-900.avif")} />
            { }
            <img src={asset("/media/luz/tarde-alta-600.webp")} alt="" width={900} height={1240} loading="lazy" decoding="async" />
          </picture>
          <div ref={letrasRef} className={styles.letras}>
            <Nombre texto={g.corto} />
          </div>
        </div>
        <div className={styles.apagadas} aria-hidden="true">
          <Nombre texto={g.corto} />
        </div>

        <ul className={styles.gente}>
          {gente.map((p, i) => (
            <li
              key={p.product.id}
              className={styles.persona}
              data-persona=""
              data-pieza=""
              data-activa={i === activa ? "" : undefined}
              data-alfrente={i === alFrente ? "" : undefined}
              onPointerEnter={alPasar(i)}
              onFocus={() => elegir(i, false)}
            >
              {getGiro(p.persona) ? (
                <Giro
                  ref={(h) => {
                    giros.current[i] = h;
                  }}
                  id={p.persona}
                  front={p.color.cutout!.front}
                  back={p.color.cutout!.back}
                  alt={`Modelo con la ${p.product.name}`}
                  label={`${p.product.name} puesta`}
                  sizes={SIZES}
                  initial={p.casa}
                  phase={i * 0.9}
                  hover
                  demo={i === 0}
                  primero={i === activa}
                  noShadow
                  firme
                  className={styles.giro}
                  onUse={() => {
                    setUsada(true);
                    elegir(i, false);
                  }}
                />
              ) : (
                <Photo id={p.color.images.at(-1) ?? ""} sizes={SIZES} className={styles.foto} imgClassName={styles.fotoImg} />
              )}
            </li>
          ))}
        </ul>
        <p className={styles.pista} data-usada={usada ? "" : undefined} aria-hidden="true">
          Desliza para girar
        </p>
      </div>

      <div className={styles.ficha}>
        <div className={styles.caras} role="group" aria-label="Elige una pieza">
          {gente.map((p, i) => {
            const e = getGiro(p.persona);
            return (
              <button key={p.product.id} type="button" className={styles.cara} aria-pressed={i === activa} onClick={() => elegir(i)} data-testid={`elige-${p.product.slug}`}>
                {e?.fotos ? (
                  <picture>
                    <source type="image/avif" srcSet={asset(`${e.base}/frente-${e.fotos[0]}.avif`)} />
                    <img src={asset(`${e.base}/frente-${e.fotos[0]}.webp`)} alt="" width={e.w} height={e.h} loading="lazy" decoding="async" />
                  </picture>
                ) : null}
                <span>{p.corto}</span>
              </button>
            );
          })}
        </div>

        {/* Un letrero por persona, justo abajo de ella. Solo el elegido trae su botón. */}
        <ul className={styles.letreros}>
          {gente.map((p, i) => (
            <li key={p.product.id} className={styles.letrero} data-activa={i === activa ? "" : undefined} onPointerEnter={alPasar(i)} onFocus={() => elegir(i, false)}>
              <h3 className={styles.titulo}>
                <Link href={productHref(p.product.slug, p.color.id)}>{p.product.name}</Link>
              </h3>
              {i === activa ? (
                <>
                  <p className={styles.estado} data-confirmada={p.confirmada ? "" : undefined}>
                    {p.confirmada ? "Confirmada para el 002" : "En votación"}
                  </p>
                  <div className={styles.accion}>
                    {p.confirmada ? (
                      <Link href="/#prendas-002" className="btn btn--lg" data-testid="apartar-btn">
                        Apartar la mía
                        <ArrowIcon className="btn__arrow" />
                      </Link>
                    ) : voto ? (
                      <a href={voto} target="_blank" rel="noopener noreferrer" className="btn btn--lg" data-testid="want-btn">
                        <WhatsAppIcon size={21} />
                        Voto por esta
                        <span className="sr-only">: {p.product.name}. Abre WhatsApp en otra pestaña</span>
                      </a>
                    ) : null}
                  </div>
                </>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
      <p className={`container ${styles.fine}`}>{seleccion.fine}</p>
    </section>
  );
}
