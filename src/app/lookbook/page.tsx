import type { Metadata } from "next";
import { Lookbook } from "@/components/editorial/Lookbook";
import { getCatalog } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Lookbook",
  description: "Lookbook del DROP 001 de ALVENTO: caída, textura y relieve de hoodies y pants en negro y gris jaspe.",
  alternates: { canonical: absoluteUrl("/lookbook/") },
  openGraph: { url: absoluteUrl("/lookbook/"), images: [{ url: absoluteUrl("/og/look-calle-negro.jpg") }] },
};

export default async function LookbookPage() {
  const catalog = await getCatalog();
  return <Lookbook catalog={catalog} variant="page" />;
}
