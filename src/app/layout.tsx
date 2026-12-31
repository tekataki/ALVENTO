import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, Instrument_Serif, Playfair_Display } from "next/font/google";
import type { ReactNode } from "react";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Panels } from "@/components/layout/Panels";
import { PreviewBanner } from "@/components/layout/PreviewBanner";
import { StoreProvider } from "@/components/store/StoreProvider";
import { getCatalog } from "@/lib/catalog";
import { introBootScript } from "@/lib/intro";
import { absoluteUrl, BASE_PATH, isPreview, SITE, SITE_URL } from "@/lib/site";
import "./globals.css";
import "@/components/intro/intro.css";

// Archivo variable (peso y ancho) para todo; Instrument Serif solo en "El viento" del hero;
// Playfair Display negra e itálica en "espalda." y "volteamos." (la escena del 002), e IBM Plex
// Mono solo en el ticket. Todas OFL, con acentos.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", axes: ["wdth"] });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-instrument",
  display: "swap",
});
const playfair = Playfair_Display({ subsets: ["latin"], weight: "900", style: "italic", variable: "--font-playfair", display: "swap", preload: false });
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap", preload: false });

export const metadata: Metadata = {
  metadataBase: new URL(`${SITE_URL}/`),
  title: { default: `${SITE.name} · ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  alternates: { canonical: absoluteUrl("/") },
  openGraph: {
    type: "website",
    locale: SITE.locale,
    siteName: SITE.name,
    url: absoluteUrl("/"),
    images: [{ url: absoluteUrl("/og/campana-jardin-h.jpg"), width: 1200, height: 630, alt: "Cuatro modelos de espaldas con hoodies ALVENTO al atardecer" }],
  },
  twitter: { card: "summary_large_image" },
  robots: isPreview ? { index: false, follow: false, googleBot: { index: false, follow: false } } : { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0b0908",
  // Oscuro de origen: evita que Samsung Internet y Chrome le volteen los colores.
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const catalog = await getCatalog();

  return (
    <html
      lang={SITE.lang}
      className={`${archivo.variable} ${instrument.variable} ${playfair.variable} ${plexMono.variable}`}
      data-preview={isPreview ? "" : undefined}
      suppressHydrationWarning
    >
      <head>
        {/* Decide la intro antes del primer cuadro (ver src/lib/intro.ts). */}
        <script dangerouslySetInnerHTML={{ __html: introBootScript(BASE_PATH) }} />
      </head>
      <body>
        <a href="#contenido" className="skip-link">
          Saltar al contenido
        </a>
        <StoreProvider catalog={catalog} allowReference={isPreview}>
          <AnnouncementBar note={isPreview ? <PreviewBanner /> : null} />
          <Header />
          <main id="contenido" tabIndex={-1}>
            {children}
          </main>
          <Footer catalog={catalog} />
          <Panels />
        </StoreProvider>
      </body>
    </html>
  );
}
