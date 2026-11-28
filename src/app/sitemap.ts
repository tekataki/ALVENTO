import type { MetadataRoute } from "next";
import { getCatalog } from "@/lib/catalog";
import { publishedProducts, visibleDrops } from "@/lib/catalog/queries";
import { dropHref, productHref } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getCatalog();
  const now = new Date(catalog.generatedAt);
  return [
    { url: absoluteUrl("/"), lastModified: now, priority: 1 },
    { url: absoluteUrl("/tienda/"), lastModified: now, priority: 0.9 },
    { url: absoluteUrl("/historia/"), lastModified: now, priority: 0.7 },
    { url: absoluteUrl("/drops/"), lastModified: now, priority: 0.7 },
    { url: absoluteUrl("/lookbook/"), lastModified: now, priority: 0.5 },
    ...publishedProducts(catalog).map((p) => ({ url: absoluteUrl(productHref(p.slug)), lastModified: now, priority: 0.8 })),
    ...visibleDrops(catalog).map((d) => ({ url: absoluteUrl(dropHref(d.slug)), lastModified: now, priority: 0.6 })),
  ];
}
