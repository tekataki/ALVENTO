import Link from "next/link";
import { ArrowIcon } from "@/components/ui/icons";
import styles from "./page.module.css";

export default function NotFound() {
  return (
    <div className="container">
      <header className={styles.pageHead} style={{ minHeight: "60svh" }}>
        <p className="label muted">404</p>
        <h1 className={styles.pageTitle}>Esta página se la llevó el viento.</h1>
        <p className={styles.pageLead}>La dirección no existe o la prenda ya no está publicada.</p>
        <p style={{ marginTop: 28, display: "flex", gap: 10, flexWrap: "wrap" }}>
          <Link href="/tienda/" className="btn btn--lg">
            Ver colección <ArrowIcon />
          </Link>
          <Link href="/" className="btn btn--lg btn--ghost">
            Ir al inicio
          </Link>
        </p>
      </header>
    </div>
  );
}
