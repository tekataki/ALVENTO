import type { Metadata } from "next";
import { ShopTheLook } from "@/components/story/ShopTheLook";
import { getCatalog } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Shop the look",
  description:
    "Shop the look del DROP 001 de ALVENTO: hoodies y pants en negro y gris jaspe, vistos en movimiento. Toca cada prenda para ver su ficha.",
  alternates: { canonical: absoluteUrl("/lookbook/") },
  openGraph: { url: absoluteUrl("/lookbook/"), images: [{ url: absoluteUrl("/og/look-calle-negro.jpg") }] },
};

export default async function LookbookPage() {
  const catalog = await getCatalog();
  return <ShopTheLook catalog={catalog} variant="page" />;
}
