import type { SiteSettings } from "@/lib/catalog/types";
import { socialChannels } from "./channels";
import styles from "./SocialLinks.module.css";

type Variant = "list" | "icons";

/**
 * Redes oficiales de ALVENTO (Instagram, TikTok, YouTube) desde `catalog.settings.social`.
 * - `list`: icono + red + handle (pie, menú).
 * - `icons`: solo iconos redondos de 48 px (el nombre va para lectores de pantalla).
 * Las redes en null no se pintan; sin ninguna, no se pinta nada.
 */
export function SocialLinks({
  social,
  variant = "list",
  tone = "dark",
  className,
}: {
  social: SiteSettings["social"];
  variant?: Variant;
  /** Fondo sobre el que va: "dark" (negro) o "light". */
  tone?: "dark" | "light";
  className?: string;
}) {
  const channels = socialChannels(social);
  if (!channels.length) return null;

  return (
    <ul className={`${styles.list} ${className ?? ""}`} data-variant={variant} data-tone={tone} data-testid="social-links">
      {channels.map(({ id, label, handle, url, Icon }) => (
        <li key={id}>
          <a href={url} target="_blank" rel="noopener noreferrer" className={styles.link} data-social={id}>
            <span className={styles.icon}>
              <Icon size={variant === "icons" ? 20 : 18} />
            </span>
            {variant === "list" ? (
              <span className={styles.text}>
                <span className={styles.label}>{label}</span>
                <span className={styles.handle}>{handle}</span>
              </span>
            ) : (
              <span className="sr-only">
                {label} {handle}
              </span>
            )}
            <span className="sr-only"> (se abre en una pestaña nueva)</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
