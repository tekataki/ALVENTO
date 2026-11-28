import type { MetadataRoute } from "next";
import { absoluteUrl, isPreview } from "@/lib/site";

export const dynamic = "force-static";

/** La vista previa no se indexa; producción expone el sitemap. */
export default function robots(): MetadataRoute.Robots {
  if (isPreview) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return { rules: [{ userAgent: "*", allow: "/" }], sitemap: absoluteUrl("/sitemap.xml") };
}
