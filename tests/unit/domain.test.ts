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
  UNCONFIRMED_STOCK_MAX,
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
    expect(checkPurchasable(sample, hoodie, m!, true)).toEqual({ ok: true, unitPriceCents: 129000, maxQuantity: 2, quote: false, reserve: false });
    expect(checkPurchasable(sample, hoodie, s!, true)).toEqual({ ok: false, reason: "sold_out" });
    // Sin precio confirmado se puede pedir, pero la tienda lo cotiza por WhatsApp.
    expect(checkPurchasable(sample, hoodie, m!, false)).toEqual({ ok: true, unitPriceCents: null, maxQuantity: 2, quote: true, reserve: false });
    // En borrador o ya cerrado no se vende ni se aparta.
    for (const status of ["draft", "closed"] as const) {
      const shut = { drops: sample.drops.map((d) => ({ ...d, status })) };
      expect(checkPurchasable(shut, hoodie, m!, true)).toEqual({ ok: false, reason: "drop_not_live" });
    }
    expect(priceOf(hoodie, m!, false)).toEqual({ cents: null, status: "pending" });
  });

  it("un drop anunciado o con fecha se aparta: sin precio, aunque ya esté capturado", () => {
    const hoodie = productBySlug(sample, "hoodie-estructura-01")!;
    const [s, m] = variantsOfColor(hoodie, "negro");
    for (const status of ["announced", "scheduled"] as const) {
      const soon = { drops: sample.drops.map((d) => ({ ...d, status })) };
      expect(checkPurchasable(soon, hoodie, m!, true)).toEqual({ ok: true, unitPriceCents: null, maxQuantity: 2, quote: false, reserve: true });
      // Cero existencias en algo que aún no se produce no es "agotada".
      expect(checkPurchasable(soon, hoodie, s!, true)).toMatchObject({ ok: true, reserve: true, maxQuantity: UNCONFIRMED_STOCK_MAX });
      expect(checkPurchasable(soon, hoodie, { ...m!, stock: 80 }, true)).toMatchObject({ maxQuantity: UNCONFIRMED_STOCK_MAX });
      expect(checkPurchasable(soon, hoodie, { ...m!, status: "hidden" }, true)).toEqual({ ok: false, reason: "unavailable" });
    }
    expect(checkPurchasable(sample, { ...hoodie, status: "draft" }, m!, true)).toEqual({ ok: false, reason: "not_published" });
  });

  it("las piezas del Drop 002 se apartan y nunca traen precio", () => {
    const next = publishedProducts(sample).filter((p) => p.dropId === "drp_002");
    expect(next).toHaveLength(4);
    for (const product of next) {
      expect(priceOf(product, null, true).cents).toBeNull();
      expect(checkPurchasable(sample, product, product.variants[0]!, true)).toEqual({
        ok: true,
        unitPriceCents: null,
        maxQuantity: UNCONFIRMED_STOCK_MAX,
        quote: false,
        reserve: true,
      });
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

  it("solo apartados: el mensaje pide que avisen y no habla de dinero", () => {
    const only = [
      { variantId: "prd_sudadera_orbita__negro__m", quantity: 1, seenPriceCents: null, addedAt: 1 },
      { variantId: "prd_chaqueta_piloto__azul__l", quantity: 2, seenPriceCents: null, addedAt: 2 },
    ];
    const o = buildOrderRequest({
      cart: resolveCart(only, sample, true),
      reference: "ALV-TEST06",
      now: new Date("2026-12-25T20:00:00Z"),
      site: "x",
      env: "preview",
      catalog: "sample",
      promoCode: "DALI10",
      invoiceRequested: true,
      customer: { name: "Aisha", city: "", note: "" },
      drops: sample.drops,
    });
    expect(o.lines).toEqual([]);
    expect(o.units).toBe(0);
    expect(o.reserveUnits).toBe(3);
    expect(o.reserves[0]).toEqual({
      productId: "prd_sudadera_orbita",
      variantId: "prd_sudadera_orbita__negro__m",
      sku: "D2-SUDADERA-NEG-M",
      name: "Sudadera Órbita",
      color: "Negro",
      size: "M",
      quantity: 1,
      drop: "Drop 002",
    });
    // Nada que cobrar: ni total, ni descuento, ni factura.
    expect(o).toMatchObject({ subtotalCents: 0, estimatedTotalCents: null, discount: null, invoiceRequested: false });
    const message = buildOrderMessage(o);
    expect(message).toContain("Soy Aisha. Quiero apartar:");
    expect(message).toContain("• *Sudadera Órbita*\n   Negro · Talla M · Cant. 1");
    expect(message).toContain("• *Chaqueta Piloto*\n   Azul · Talla L · Cant. 2");
    expect(message).toContain("Son del Drop 002. No pago nada todavía, nomás avísenme cuando salgan.");
    expect(message).toContain("Mi código de atleta DALI10 (Dalí)");
    expect(message).toContain("Claves para apartar: D2-SUDADERA-NEG-M, D2-CHAQUETA-AZU-L x2");
    expect(message).not.toMatch(/\$|Subtotal|Total|Envío|factura|cotizar/);
  });

  it("pedido con apartados: van en su propio bloque y no mueven el total", () => {
    const mixed = [...lines, { variantId: "prd_sudadera_orbita__negro__m", quantity: 1, seenPriceCents: null, addedAt: 3 }];
    const o = buildOrderRequest({
      cart: resolveCart(mixed, sample, true),
      reference: "ALV-TEST07",
      now: new Date("2026-12-25T20:00:00Z"),
      site: "x",
      env: "preview",
      catalog: "sample",
      promoCode: "VIENTO15",
      drops: sample.drops,
    });
    expect(o.units).toBe(3);
    expect(o.lines).toHaveLength(2);
    expect(o.subtotalCents).toBe(387000);
    expect(o.quoteUnits).toBe(0);
    expect(o.discount).toMatchObject({ amountCents: 58050 });
    expect(o.estimatedTotalCents).toBe(328950);
    const message = buildOrderMessage(o);
    expect(message).toContain("Quiero hacer este pedido:");
    const block = message.split("*Quiero apartar:*")[1]!;
    expect(block).toContain("• *Sudadera Órbita*");
    expect(block).toContain("Es del Drop 002. No pago nada todavía, nomás avísenme cuando salga.");
    expect(message.indexOf("*Quiero apartar:*")).toBeGreaterThan(message.indexOf("Total estimado"));
    expect(message).toContain("Claves para surtir: D1-HOODIEES-NEG-M x2, D1-HOODIEES-GRI-L\nClaves para apartar: D2-SUDADERA-NEG-M");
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
