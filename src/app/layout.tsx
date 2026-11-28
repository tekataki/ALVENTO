import type { Metadata, Viewport } from "next";
import { Archivo, IBM_Plex_Mono, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";
import { CartSection } from "@/components/cart/CartSection";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Panels } from "@/components/layout/Panels";
import { PreviewBanner } from "@/components/layout/PreviewBanner";
import { StoreProvider } from "@/components/store/StoreProvider";
import { MagneticLayer } from "@/components/ui/MagneticLayer";
import { getCatalog } from "@/lib/catalog";
import { introBootScript } from "@/lib/intro";
import { absoluteUrl, BASE_PATH, isPreview, SITE, SITE_URL } from "@/lib/site";
import "./globals.css";
import "@/components/intro/intro.css";

// Tres registros: Archivo (titulares e interfaz), Instrument Serif Italic (línea de
// campaña) e IBM Plex Mono (contador y datos de lanzamiento). Todas OFL, con acentos.
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap" });
const instrument = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-instrument",
  display: "swap",
});
const plexMono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono", display: "swap" });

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
    images: [{ url: absoluteUrl("/og/campana-jardin-h.jpg"), width: 1200, height: 630, alt: "Campaña DROP 001 de ALVENTO" }],
  },
  twitter: { card: "summary_large_image" },
  robots: isPreview ? { index: false, follow: false, googleBot: { index: false, follow: false } } : { index: true, follow: true },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#050505",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const catalog = await getCatalog();

  return (
    <html
      lang={SITE.lang}
      className={`${archivo.variable} ${instrument.variable} ${plexMono.variable}`}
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
          <AnnouncementBar />
          <Header />
          <main id="contenido" tabIndex={-1}>
            {children}
          </main>
          <CartSection />
          <Footer catalog={catalog} />
          <Panels />
          <MagneticLayer />
          {isPreview ? <PreviewBanner /> : null}
        </StoreProvider>
      </body>
    </html>
  );
}
