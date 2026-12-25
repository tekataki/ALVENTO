import { describe, expect, it, vi } from "vitest";
import { buildStaticCatalog } from "@/lib/catalog/static-source";
import type { Catalog } from "@/lib/catalog/types";
import { resolveCart } from "@/lib/cart/cart";
import { canPayByCard, cardRequest, createCardCheckout } from "@/lib/checkout/card";
import { buildOrderRequest } from "@/lib/checkout/order";
import { prepareCobro } from "../../pagos/src/cobro";
import { handle } from "../../pagos/src/index";

/** La muestra, pero con el precio del hoodie ya confirmado: así se vería la tienda abierta. */
const confirmed: Catalog = (() => {
  const sample = buildStaticCatalog("sample");
  return { ...sample, source: "static", products: sample.products.map((p) => (p.priceStatus === "reference" ? { ...p, priceStatus: "confirmed" as const } : p)) };
})();
const HOODIE_M = "prd_hoodie_estructura_01__negro__m";
const HOODIE_S = "prd_hoodie_estructura_01__negro__s";
const PANTS_M = "prd_pants_estructura_01__negro__m";
const ORBITA_M = "prd_sudadera_orbita__negro__m";
const options = { catalog: confirmed, site: "https://tienda.test", shippingCents: null, now: new Date("2026-12-24T20:00:00Z") };
const body = (over: Record<string, unknown> = {}) => ({ reference: "ALV-7K3P9Q", items: [{ variantId: HOODIE_M, quantity: 2 }], code: null, customer: { name: "", city: "", note: "" }, invoice: false, ...over });

describe("cobro con tarjeta (servicio)", () => {
  it("pone los precios del catálogo e ignora los que vengan de la página", () => {
    const result = prepareCobro(body({ items: [{ variantId: HOODIE_M, quantity: 2, unitPriceCents: 1, price: 1 }], total: 1 }), options);
    if (!result.ok) throw new Error(result.error);
    const { session, coupon } = result.cobro;
    expect(session.get("line_items[0][price_data][unit_amount]")).toBe("129000");
    expect(session.get("line_items[0][quantity]")).toBe("2");
    expect(session.get("line_items[0][price_data][currency]")).toBe("mxn");
    expect(session.get("line_items[0][price_data][product_data][name]")).toBe("Hoodie Estructura 01");
    expect(session.get("client_reference_id")).toBe("ALV-7K3P9Q");
    expect(session.get("success_url")).toBe("https://tienda.test/?pago=listo");
    expect(session.has("shipping_options[0][shipping_rate_data][type]")).toBe(false);
    expect(coupon).toBeNull();
  });

  it("descuenta lo mismo que se vio en el carrito y anota el código", () => {
    const result = prepareCobro(body({ code: "viento15", customer: { name: "Aisha", city: "Ciudad Guzmán", note: "" }, invoice: true }), { ...options, shippingCents: 9900 });
    if (!result.ok) throw new Error(result.error);
    expect(result.cobro.coupon?.get("amount_off")).toBe("38700");
    expect(result.cobro.coupon?.get("max_redemptions")).toBe("1");
    expect(result.cobro.coupon?.get("name")?.length).toBeLessThanOrEqual(40);
    expect(result.cobro.session.get("metadata[codigo]")).toBe("VIENTO15");
    expect(result.cobro.session.get("metadata[ciudad]")).toBe("Ciudad Guzmán");
    expect(result.cobro.session.get("metadata[factura]")).toBe("sí");
    expect(result.cobro.session.get("shipping_options[0][shipping_rate_data][fixed_amount][amount]")).toBe("9900");
  });

  it("no cobra lo agotado, lo que no alcanza, lo que no tiene precio ni pedidos raros", () => {
    const error = (over: Record<string, unknown>) => {
      const r = prepareCobro(body(over), options);
      return r.ok ? null : r.error;
    };
    expect(error({ items: [{ variantId: HOODIE_S, quantity: 1 }] })).toBe("stock");
    expect(error({ items: [{ variantId: HOODIE_M, quantity: 3 }] })).toBe("stock");
    expect(error({ items: [{ variantId: "no-existe", quantity: 1 }] })).toBe("stock");
    expect(error({ items: [{ variantId: PANTS_M, quantity: 1 }] })).toBe("price");
    // Lo apartado del próximo drop nunca se cobra, ni solo ni junto con algo que sí se vende.
    expect(error({ items: [{ variantId: ORBITA_M, quantity: 1 }] })).toBe("stock");
    expect(error({ items: [{ variantId: HOODIE_M, quantity: 1 }, { variantId: ORBITA_M, quantity: 1 }] })).toBe("stock");
    expect(error({ items: [] })).toBe("request");
    expect(error({ items: [{ variantId: HOODIE_M, quantity: -1 }] })).toBe("request");
    expect(error({ items: [{ variantId: HOODIE_M, quantity: 1.5 }] })).toBe("request");
    expect(error({ items: [{ variantId: HOODIE_M, quantity: 1 }, { variantId: HOODIE_M, quantity: 1 }] })).toBe("request");
    expect(error({ reference: "ALV-<script>" })).toBe("request");
  });

  it("solo atiende a la tienda, y con los datos de hoy todavía no cobra nada", async () => {
    const env = { STRIPE_SECRET_KEY: "prueba", SITIO: "https://tienda.test/" };
    const fetcher = vi.fn();
    const post = (origin: string, payload: unknown = body()) =>
      handle(new Request("https://pagos.test/cobro", { method: "POST", headers: { Origin: origin }, body: JSON.stringify(payload) }), env, fetcher as unknown as typeof fetch);
    expect((await post("https://otra.test")).status).toBe(403);
    expect((await post("https://tienda.test", { items: "x" })).status).toBe(400);
    // Sin precios confirmados en commercial.ts no hay cobro posible.
    const response = await post("https://tienda.test");
    expect(response.status).toBe(409);
    expect(response.headers.get("Access-Control-Allow-Origin")).toBe("https://tienda.test");
    expect((await handle(new Request("https://pagos.test/cobro", { method: "OPTIONS" }), env)).status).toBe(204);
    expect((await handle(new Request("https://pagos.test/otra", { method: "POST" }), env)).status).toBe(404);
    expect(fetcher).not.toHaveBeenCalled();
  });
});

describe("cobro con tarjeta (tienda)", () => {
  const order = (id: string) =>
    buildOrderRequest({
      cart: resolveCart([{ variantId: id, quantity: 1, seenPriceCents: null, addedAt: 1 }], confirmed, false),
      reference: "ALV-7K3P9Q",
      now: new Date("2026-12-24T20:00:00Z"),
      site: "x",
      env: "production",
      catalog: "static",
    });
  const answer = (status: number, data: unknown) => (async () => Response.json(data, { status })) as unknown as typeof fetch;

  it("sin servicio conectado o con piezas por cotizar no hay botón", () => {
    expect(canPayByCard(order(HOODIE_M), "")).toBe(false);
    expect(canPayByCard(order(PANTS_M), "https://pagos.test")).toBe(false);
    expect(canPayByCard(order(HOODIE_M), "https://pagos.test")).toBe(true);
  });

  it("manda ids y cantidades, nunca importes", () => {
    const sent = JSON.stringify(cardRequest(order(HOODIE_M)));
    expect(sent).toContain(HOODIE_M);
    expect(sent).not.toContain("129000");
  });

  it("solo abre páginas de Stripe y traduce los errores", async () => {
    const endpoint = "https://pagos.test";
    const pay = (fetcher: typeof fetch) => createCardCheckout(order(HOODIE_M), { endpoint, fetcher });
    expect(await pay(answer(200, { url: "https://checkout.stripe.com/c/pay/cs_test_1" }))).toEqual({ ok: true, url: "https://checkout.stripe.com/c/pay/cs_test_1" });
    expect(await pay(answer(200, { url: "https://malo.test/pagar" }))).toEqual({ ok: false, error: "network" });
    expect(await pay(answer(409, { error: "stock" }))).toEqual({ ok: false, error: "stock" });
    expect(await pay((async () => Promise.reject(new Error("sin red"))) as unknown as typeof fetch)).toEqual({ ok: false, error: "network" });
  });
});
