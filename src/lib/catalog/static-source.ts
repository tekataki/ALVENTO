import { publicLayer, previewLayer, type CommercialLayer } from "@/data/commercial";
import { baseDrops } from "@/data/drops";
import { lookbook } from "@/data/lookbook";
import { baseProducts, categories } from "@/data/products";
import { storeConfig } from "@/config/store.config";
import type { Catalog, Drop, Product } from "./types";

/** Une la identidad de las prendas con una capa comercial. */
export function buildStaticCatalog(kind: "sample" | "static"): Catalog {
  const layer: CommercialLayer = kind === "sample" ? previewLayer : publicLayer;

  const products: Product[] = baseProducts.map((base) => {
    const c = layer.products[base.id];
    return {
      ...base,
      status: c?.status ?? "draft",
      priceCents: c?.priceCents ?? null,
      priceStatus: c?.priceStatus ?? "pending",
      variants: base.variants.map((v) => ({
        ...v,
        stock: c?.stock?.[`${v.colorId}/${v.size}`] ?? null,
      })),
    };
  });

  const drops: Drop[] = baseDrops.map((base) => {
    const c = layer.drops[base.id];
    return { ...base, status: c?.status ?? "draft", launchAt: c?.launchAt ?? null };
  });

  return {
    source: kind,
    isSample: kind === "sample",
    categories,
    products,
    drops,
    lookbook,
    settings: storeConfig,
    generatedAt: new Date().toISOString(),
  };
}
