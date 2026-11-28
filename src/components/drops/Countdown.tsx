"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useStore } from "@/components/store/StoreProvider";
import { RollLabel } from "@/components/ui/RollLabel";
import { ArrowIcon } from "@/components/ui/icons";
import type { Drop, DropStatus } from "@/lib/catalog/types";
import { clock, noopSubscribe } from "@/lib/drops/clock";
import { countdownParts, dropPhase, formatLaunch, pad2, parseLaunchInstant } from "@/lib/drops/countdown";
import { dropHref } from "@/lib/routes";
import { fetchCurrentDropStatus, readSimulation, simulateDrop } from "./dropStatus";
import styles from "./Countdown.module.css";

/**
 * Contador de lanzamiento. El número visible no se anuncia cada segundo: el lector
 * de pantalla recibe la fecha completa y solo los cambios de estado. El reloj nunca
 * abre ventas: al llegar a cero se consulta el estado vigente del drop.
 */
export function Countdown({ drop: initial, tone = "light" }: { drop: Drop; tone?: "light" | "dark" }) {
  const { catalog } = useStore();
  const search = useSyncExternalStore(noopSubscribe, () => window.location.search, () => "");
  const sim = useMemo(() => (search ? readSimulation() : null), [search]);
  const [anchor] = useState(() => Date.now());
  const drop = useMemo(() => simulateDrop(initial, sim, anchor), [initial, sim, anchor]);

  // Publicado, cerrado o sin fecha no dependen del reloj: el HTML del servidor (y sin
  // JavaScript) ya muestra ese estado. Solo hay tic mientras exista una fecha por delante.
  const target = parseLaunchInstant(drop.launchAt);
  const clockFree = drop.status === "live" || drop.status === "closed" || target === null;
  const now = useSyncExternalStore(clockFree ? noopSubscribe : clock.subscribe, clock.getSnapshot, clock.getServerSnapshot);
  const phase = clockFree ? dropPhase(drop, 0) : now === null ? null : dropPhase(drop, now);
  const checkKey = `${drop.id}:${drop.launchAt ?? ""}`;
  const [check, setCheck] = useState<{ key: string; status: DropStatus | null; error: boolean } | null>(null);

  useEffect(() => {
    if (phase !== "pending") return;
    let cancelled = false;
    fetchCurrentDropStatus(catalog, drop, sim).then(
      (status) => !cancelled && setCheck({ key: checkKey, status, error: false }),
      () => !cancelled && setCheck({ key: checkKey, status: null, error: true }),
    );
    return () => {
      cancelled = true;
    };
  }, [phase, checkKey, catalog, drop, sim]);

  const resolved = check?.key === checkKey ? check : null;
  const checking = phase === "pending" && !resolved;
  const effective = phase === "pending" && resolved?.status === "live" ? "live" : phase;
  const launch = drop.launchAt ? formatLaunch(drop.launchAt, drop.launchTimeZone) : null;
  const parts = target !== null && now !== null ? countdownParts(target, now) : null;
  const announcement = resolved
    ? resolved.status === "live"
      ? `${drop.code} ya está disponible.`
      : `El contador de ${drop.code} llegó a cero. Lanzamiento por confirmar.`
    : "";

  return (
    <div className={styles.countdown} data-tone={tone} data-phase={effective ?? "loading"} data-testid="countdown">
      {effective === "live" ? (
        <div className={styles.state}>
          <p className={styles.stateTitle}>Disponible ahora</p>
          <Link href={dropHref(drop.slug)} className={`btn ${tone === "dark" ? "btn--light" : ""}`}>
            <RollLabel>Ver drop</RollLabel>
            <ArrowIcon className="btn__arrow" />
          </Link>
        </div>
      ) : effective === "tba" || (effective === null && !drop.launchAt) ? (
        <div className={styles.state}>
          <p className={styles.stateTitle}>Fecha por anunciar</p>
          <p className={styles.stateText}>Publicaremos fecha y hora aquí en cuanto estén confirmadas.</p>
        </div>
      ) : effective === "closed" ? (
        <div className={styles.state}>
          <p className={styles.stateTitle}>Drop cerrado</p>
        </div>
      ) : effective === "pending" ? (
        <div className={styles.state}>
          <p className={styles.stateTitle}>{checking ? "Consultando estado…" : "Lanzamiento por confirmar"}</p>
          <p className={styles.stateText}>
            {resolved?.error
              ? "No pudimos consultar el estado. Vuelve a intentar en un momento."
              : "La hora llegó; el drop se abre cuando la tienda lo publique."}
          </p>
        </div>
      ) : (
        <>
          <div className={`${styles.digits} mono`} aria-hidden="true">
            {(
              [
                ["días", parts?.days],
                ["horas", parts?.hours],
                ["min", parts?.minutes],
                ["seg", parts?.seconds],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className={styles.unit}>
                <span className={styles.value}>{value === undefined ? "––" : pad2(value)}</span>
                <span className={styles.unitLabel}>{label}</span>
              </div>
            ))}
          </div>
          {launch ? (
            <p className={styles.when}>
              <span className="sr-only">Lanzamiento: </span>
              <time dateTime={drop.launchAt ?? undefined}>
                {launch.date} · {launch.time}
              </time>{" "}
              <span className="muted">({launch.zoneLabel})</span>
            </p>
          ) : null}
        </>
      )}
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}
