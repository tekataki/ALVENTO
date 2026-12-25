import Link from "next/link";
import { Escenario } from "@/components/garment/Escenario";
import { ArrowIcon } from "@/components/ui/icons";
import styles from "./not-found.module.css";

/** 404: la prenda también te da la espalda, pero hay por dónde regresar. */
export default function NotFound() {
  return (
    <div className={`container ${styles.page}`}>
      <div>
        <h1>Aquí no hay nada.</h1>
        <p>La dirección cambió o la prenda ya no está publicada.</p>
        <div className={styles.actions}>
          <Link href="/#prendas" className="btn btn--lg">
            Ver las prendas <ArrowIcon className="btn__arrow" />
          </Link>
          <Link href="/" className="btn btn--lg btn--ghost">
            Ir al inicio
          </Link>
        </div>
      </div>
      <Escenario front="hoodie-negro-frente" back="hoodie-negro-espalda" home="back" alt="Hoodie negro de espaldas" label="Hoodie negro" sizes="(max-width: 899px) 96vw, 50vw" wall="404" className={styles.stage} />
    </div>
  );
}
