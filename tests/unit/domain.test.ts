import { describe, expect, it } from "vitest";
import { buildStaticCatalog } from "@/lib/catalog/static-source";
import {
  availabilityOf,
  checkPurchasable,
  colorAvailability,
  lookProducts,
  priceOf,
  productBySlug,
  publishedProducts,
  soldOutLabel,
  variantsOfColor,
} from "@/lib/catalog/queries";
import { buildSku, skuSlug } from "@/lib/catalog/sku";
import { mapSupabaseRows, type ProductRow } from "@/lib/catalog/supabase-source";
import { resolveCart } from "@/lib/cart/cart";
import { buildOrderRequest, createReference } from "@/lib/checkout/order";
import { buildOrderMessage, buildWhatsAppUrl } from "@/lib/checkout/whatsapp";
import { countdownParts, dropPhase, formatLaunch, parseLaunchInstant } from "@/lib/drops/countdown";
import { formatMXN, formatMXNLabel } from "@/lib/money";
import { normalizeWhatsAppPhone } from "@/config/store.config";

const sample = buildStaticCatalog("sample");
const pub = buildStaticCatalog("static");

describe("dinero", () => {
  it("formatea centavos con es-MX y MXN", () => {
    expect(formatMXN(129000)).toBe("$1,290");
    expect(formatMXN(129050)).toBe("$1,290.50");
    expect(formatMXNLabel(258000)).toBe("$2,580 MXN");
  });
});

describe("tallas agotadas", () => {
  const sizes = (stock: Array<number | null>) => {
    const variants = variantsOfColor(sample.products[0]!, sample.products[0]!.colors[0]!.id);
    return variants.map((v, i) => ({ ...v, stock: stock[i] ?? 0 }));
  };
  it("dice cuáles ya no hay", () => {
    expect(soldOutLabel(sizes([0, 2, 2, 0]))).toBe("S y XL agotadas");
    expect(soldOutLabel(sizes([0, 2, 2, 3]))).toBe("S agotada");
    expect(soldOutLabel(sizes([0, 0, 0, 1]))).toBe("S, M y L agotadas");
  });
  it("calla si están todas o si no queda ninguna", () => {
    expect(soldOutLabel(sizes([1, 1, 1, 1]))).toBe("");
    expect(soldOutLabel(sizes([0, 0, 0, 0]))).toBe("");
  });
});

describe("SKU con la convención del CRM", () => {
  it("normaliza acentos y recorta", () => {
    expect(skuSlug("Gris jaspe", 3)).toBe("GRI");
    expect(skuSlug("Ñandú café", 5)).toBe("NANDU");
    expect(buildSku(1, "Hoodie Estructura 01", "Negro", "M")).toBe("D1-HOODIEES-NEG-M");
  });
  it("cada variante del catálogo tiene SKU único", () => {
    const skus = sample.products.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });
});

describe("catálogo", () => {
  it("la muestra publica las prendas y la capa pública las deja en borrador", () => {
    expect(publishedProducts(sample).map((p) => p.slug)).toEqual([
      "hoodie-estructura-01",
      "pants-estructura-01",
      "sudadera-orbita",
      "chaqueta-piloto",
      "playera-hierro",
      "hoodie-norte",
    ]);
    expect(publishedProducts(pub)).toEqual([]);
    expect(pub.isSample).toBe(false);
    expect(productBySlug(pub, "hoodie-estructura-01")).toBeNull();
  });

  it("disponibilidad por variante y por color", () => {
    const hoodie = productBySlug(sample, "hoodie-estructura-01")!;
    const [s, m] = variantsOfColor(hoodie, "negro");
    expect(availabilityOf(s!)).toBe("sold_out");
    expect(availabilityOf(m!)).toBe("low");
    expect(colorAvailability(hoodie, "negro")).toBe("low");
    const pants = productBySlug(sample, "pants-estructura-01")!;
    expect(colorAvailability(pants, "negro")).toBe("unknown");
  });

  it("solo se puede pedir con drop activo y existencias; sin precio se cotiza", () => {
    const hoodie = productBySlug(sample, "hoodie-estructura-01")!;
    const [s, m] = variantsOfColor(hoodie, "negro");
    expect(checkPurchasable(sample, hoodie, m!, true)).toEqual({ ok: true, unitPriceCents: 129000, maxQuantity: 2, quote: false });
    expect(checkPurchasable(sample, hoodie, s!, true)).toEqual({ ok: false, reason: "sold_out" });
    // Sin precio confirmado se puede pedir, pero la tienda lo cotiza por WhatsApp.
    expect(checkPurchasable(sample, hoodie, m!, false)).toEqual({ ok: true, unitPriceCents: null, maxQuantity: 2, quote: true });
    const closedDrop = { drops: sample.drops.map((d) => ({ ...d, status: "scheduled" as const })) };
    expect(checkPurchasable(closedDrop, hoodie, m!, true)).toEqual({ ok: false, reason: "drop_not_live" });
    expect(priceOf(hoodie, m!, false)).toEqual({ cents: null, status: "pending" });
  });

  it("las piezas del Drop 002 se ven, pero todavía no se pueden pedir ni traen precio", () => {
    const next = publishedProducts(sample).filter((p) => p.dropId === "drp_002");
    expect(next).toHaveLength(4);
    for (const product of next) {
      expect(priceOf(product, null, true).cents).toBeNull();
      expect(checkPurchasable(sample, product, product.variants[0]!, true)).toEqual({ ok: false, reason: "drop_not_live" });
      // Nada de tela, medidas ni cuidados que no estén confirmados.
      expect(product.sizeGuide).toBeNull();
      expect(product.care).toEqual([]);
      expect(product.details.join(" ")).not.toMatch(/algodón|poliéster|g\/m²/);
    }
  });

  it("los looks enlazan prendas solo si todas están publicadas", () => {
    const look = sample.lookbook[1]!;
    expect(lookProducts(sample, look.products)).toHaveLength(2);
    expect(lookProducts(pub, look.products)).toEqual([]);
  });
});

describe("solicitud y WhatsApp", () => {
  const lines = [
    { variantId: "prd_hoodie_estructura_01__negro__m", quantity: 2, seenPriceCents: 129000, addedAt: 1 },
    { variantId: "prd_hoodie_estructura_01__gris-jaspe__l", quantity: 1, seenPriceCents: 129000, addedAt: 2 },
  ];
  const order = buildOrderRequest({
    cart: resolveCart(lines, sample, true),
    reference: "ALV-TEST01",
    now: new Date("2026-11-27T20:00:00Z"),
    site: "https://tekataki.github.io/ALVENTO",
    env: "preview",
    catalog: "sample",
  });

  it("arma el contrato con importes en centavos", () => {
    expect(order.subtotalCents).toBe(387000);
    expect(order.units).toBe(3);
    expect(order.estimatedTotalCents).toBe(387000);
    expect(order.discount).toBeNull();
    expect(order.invoiceRequested).toBe(false);
    expect(order.schema).toBe("alvento.order-request/v3");
    expect(order.customer).toEqual({ name: "", city: "", note: "" });
    expect(order.lines[0]).toMatchObject({ sku: "D1-HOODIEES-NEG-M", quantity: 2, lineTotalCents: 258000 });
  });

  it("aplica VIENTO15, marca la factura y deja las prendas sin precio por cotizar", () => {
    const withPants = [...lines, { variantId: "prd_pants_estructura_01__negro__m", quantity: 1, seenPriceCents: null, addedAt: 3 }];
    const o = buildOrderRequest({
      cart: resolveCart(withPants, sample, true),
      reference: "ALV-TEST02",
      now: new Date("2026-11-27T20:00:00Z"),
      site: "https://tekataki.github.io/ALVENTO",
      env: "preview",
      catalog: "sample",
      promoCode: " viento15 ",
      invoiceRequested: true,
    });
    expect(o.quoteUnits).toBe(1);
    expect(o.units).toBe(4);
    expect(o.discount).toMatchObject({ code: "VIENTO15", percent: 15, amountCents: 58050 });
    expect(o.estimatedTotalCents).toBeNull();
    expect(o.lines[2]).toMatchObject({ unitPriceCents: null, lineTotalCents: null });
    const message = buildOrderMessage(o);
    expect(message).toContain("TICKET ALV-TEST02");
    expect(message).toContain("Precio por cotizar");
    expect(message).toContain("Cupón VIENTO15 −15 %: −$580.50");
    expect(message).toContain("Necesito factura");
    expect(message).toContain("Por cotizar: 1 pieza");
  });

  it("todo por cotizar: subtotal por cotizar y el cupón viaja igual", () => {
    const pantsOnly = [{ variantId: "prd_pants_estructura_01__negro__m", quantity: 2, seenPriceCents: null, addedAt: 1 }];
    const o = buildOrderRequest({
      cart: resolveCart(pantsOnly, sample, true),
      reference: "ALV-TEST04",
      now: new Date("2026-11-27T20:00:00Z"),
      site: "x",
      env: "preview",
      catalog: "sample",
      promoCode: "VIENTO15",
    });
    expect(o.discount).toBeNull();
    expect(o.promo).toEqual({ code: "VIENTO15", percent: 15, athlete: null });
    const message = buildOrderMessage(o);
    expect(message).toContain("Subtotal: por cotizar");
    expect(message).toContain("Cupón VIENTO15 −15 %: para aplicar en la cotización");
    expect(message).not.toContain("$0");
  });

  it("código de atleta: descuenta, dice a quién se apoya y viaja con los datos de entrega", () => {
    const o = buildOrderRequest({
      cart: resolveCart(lines, sample, true),
      reference: "ALV-TEST05",
      now: new Date("2026-11-27T20:00:00Z"),
      site: "x",
      env: "preview",
      catalog: "sample",
      promoCode: "dalí10",
      customer: { name: "  Aisha \n Ríos ", city: "Ciudad Guzmán", note: "Es para regalo" },
    });
    expect(o.discount).toMatchObject({ code: "DALI10", percent: 10, amountCents: 38700 });
    expect(o.promo).toEqual({ code: "DALI10", percent: 10, athlete: "Dalí" });
    const message = buildOrderMessage(o);
    expect(message).toContain("Soy Aisha Ríos y quiero hacer este pedido:");
    expect(message).toContain("Código de atleta DALI10 (Dalí) −10 %: −$387");
    expect(message).toContain("Ciudad: Ciudad Guzmán");
    expect(message).toContain("Nota: Es para regalo");
    expect(message).toContain("Total estimado: $3,483 MXN");
  });

  it("cupón desconocido no descuenta", () => {
    const o = buildOrderRequest({
      cart: resolveCart(lines, sample, true),
      reference: "ALV-TEST03",
      now: new Date("2026-11-27T20:00:00Z"),
      site: "x",
      env: "preview",
      catalog: "sample",
      promoCode: "GRATIS100",
    });
    expect(o.discount).toBeNull();
    expect(o.estimatedTotalCents).toBe(387000);
  });

  it("codifica el resumen en la URL de WhatsApp", () => {
    const message = buildOrderMessage(order);
    expect(message).toContain("Subtotal: $3,870 MXN");
    // Las claves para surtir van al final y no se mezclan con lo que lee la persona.
    expect(message.split("\n").at(-1)).toMatch(/^Claves para surtir: D1-HOODIEES-/);
    expect(message).not.toContain("SKU");
    expect(message).toContain("Envío: por calcular");
    expect(message).toContain("Total estimado: $3,870 MXN");
    // Lo que no se pidió no se menciona.
    expect(message).not.toMatch(/factura|Nombre:|Ciudad:|Nota:/i);
    const url = buildWhatsAppUrl("5215512345678", message)!;
    expect(url.startsWith("https://wa.me/5215512345678?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1]!)).toBe(message);
    expect(url).not.toMatch(/\s/);
  });

  it("no abre un destino sin número válido", () => {
    expect(buildWhatsAppUrl(null, "hola")).toBeNull();
    expect(buildWhatsAppUrl("55-12", "hola")).toBeNull();
    expect(normalizeWhatsAppPhone("+52 1 55 1234 5678")).toBe("5215512345678");
    expect(normalizeWhatsAppPhone("123")).toBeNull();
  });

  it("referencias legibles", () => {
    expect(createReference(() => 0)).toBe("ALV-222222");
    expect(createReference()).toMatch(/^ALV-[2-9A-HJ-NP-Z]{6}$/);
  });
});

describe("contador de drop", () => {
  const launch = "2026-12-12T19:00:00-06:00";
  const target = parseLaunchInstant(launch)!;

  it("exige instante con zona", () => {
    expect(parseLaunchInstant("2026-12-12T19:00:00")).toBeNull();
    expect(target).toBe(Date.parse("2026-12-13T01:00:00Z"));
  });

  it("descompone días, horas, minutos y segundos", () => {
    const now = target - (2 * 86400 + 3 * 3600 + 4 * 60 + 5) * 1000;
    expect(countdownParts(target, now)).toMatchObject({ days: 2, hours: 3, minutes: 4, seconds: 5, done: false });
    expect(countdownParts(target, target + 1000)).toMatchObject({ days: 0, seconds: 0, done: true });
  });

  it("las fases dependen del estado, no solo del reloj", () => {
    expect(dropPhase({ status: "announced", launchAt: null }, 0)).toBe("tba");
    expect(dropPhase({ status: "scheduled", launchAt: launch }, target - 1)).toBe("scheduled");
    expect(dropPhase({ status: "scheduled", launchAt: launch }, target + 1)).toBe("pending");
    expect(dropPhase({ status: "live", launchAt: launch }, target - 1)).toBe("live");
  });

  it("muestra la hora del centro de México", () => {
    const f = formatLaunch(launch);
    expect(f.date).toBe("sábado, 12 de diciembre de 2026");
    expect(f.time).toBe("19:00 h");
  });
});

describe("adaptador Supabase", () => {
  it("mapea filas a dominio con referencias estables", () => {
    const product: ProductRow = {
      id: "6b0c…",
      external_ref: "prd_hoodie_estructura_01",
      slug: "hoodie-estructura-01",
      name: "Hoodie Estructura 01",
      category: "hoodies",
      status: "published",
      drop_id: "uuid-drop-1",
      summary: "",
      description: "",
      details: [],
      care: [],
      price_cents: 129000,
      price_status: "confirmed",
      currency: "MXN",
      size_guide: null,
      sort_order: 1,
      product_colors: [{ id: "uuid-color", slug: "negro", name: "Negro", swatch: "#111", images: ["hoodie-negro-frente"], sort_order: 0 }],
      variants: [
        {
          id: "uuid-variant",
          external_ref: "prd_hoodie_estructura_01__negro__m",
          color_id: "uuid-color",
          size: "M",
          sku: "D1-HOODIEES-NEG-M",
          price_cents: null,
          stock: 3,
          status: "active",
        },
      ],
    };
    const catalog = mapSupabaseRows({
      drops: [
        {
          id: "uuid-drop-1",
          external_ref: "drp_001",
          slug: "drop-001",
          code: "DROP 001",
          name: null,
          sequence: 1,
          status: "live",
          launch_at: null,
          launch_time_zone: "America/Mexico_City",
          summary: "",
          hero_image: null,
        },
      ],
      products: [product],
      settings: {
        whatsapp_phone: "5215512345678",
        whatsapp_status: "unconfirmed",
        instagram_handle: null,
        tiktok_handle: null,
        contact_email: null,
        shipping_status: "unconfirmed",
        shipping_summary: "",
        returns_status: "unconfirmed",
        returns_summary: "",
        current_drop_id: "uuid-drop-1",
        next_drop_id: null,
      },
    });
    const p = catalog.products[0]!;
    expect(p.id).toBe("prd_hoodie_estructura_01");
    expect(p.dropId).toBe("drp_001");
    expect(p.variants[0]).toMatchObject({ id: "prd_hoodie_estructura_01__negro__m", colorId: "negro", stock: 3 });
    expect(catalog.drops[0]!.productIds).toEqual(["prd_hoodie_estructura_01"]);
    // Un número sin confirmar nunca se expone.
    expect(catalog.settings.whatsapp).toEqual({ phone: null, status: "unconfirmed" });
    expect(catalog.settings.currentDropId).toBe("drp_001");
  });
});
