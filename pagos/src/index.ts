/**
 * Servicio de cobro de ALVENTO (Cloudflare Worker).
 *
 * La tienda es estática y no puede guardar llaves. Este servicio recibe el carrito, arma el
 * cobro con los precios confirmados de src/data/commercial.ts y regresa la dirección de la
 * página segura de Stripe. Nunca ve ni guarda una tarjeta.
 *
 *   POST /cobro  →  { url }  |  { error: "request" | "price" | "stock" | "network" }
 *
 * Cómo ponerlo a funcionar: pagos/README.md.
 */
import { buildStaticCatalog } from "@/lib/catalog/static-source";
import { prepareCobro } from "./cobro";

export interface Env {
  /** Secreto: se guarda con `wrangler secret put`, nunca en un archivo. */
  STRIPE_SECRET_KEY: string;
  /** Dirección pública de la tienda. Solo desde ahí se aceptan cobros. */
  SITIO: string;
  /** Envío fijo en centavos ("9900" = $99). Vacío = el envío se cotiza por WhatsApp. */
  ENVIO_CENTAVOS?: string;
}

const STRIPE_VERSION = "2026-12-16.endive";
const MAX_BODY = 8_000;

async function stripe(path: string, params: URLSearchParams, key: string, fetcher: typeof fetch): Promise<Record<string, unknown>> {
  const response = await fetcher(`https://api.stripe.com/v1/${path}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": STRIPE_VERSION },
    body: params.toString(),
  });
  const data = (await response.json()) as Record<string, unknown>;
  // El mensaje de Stripe puede traer datos del pedido: al registro solo va el tipo de error.
  if (!response.ok) throw new Error(`Stripe ${path}: ${response.status} ${String((data.error as { code?: string } | undefined)?.code ?? "")}`);
  return data;
}

export async function handle(request: Request, env: Env, fetcher: typeof fetch = fetch): Promise<Response> {
  const site = env.SITIO.replace(/\/+$/, "");
  const origin = new URL(site).origin;
  const headers: Record<string, string> = { "Access-Control-Allow-Origin": origin, Vary: "Origin", "Cache-Control": "no-store" };
  const reply = (status: number, body: unknown) => Response.json(body, { status, headers });

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: { ...headers, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400" },
    });
  }
  if (request.method !== "POST" || new URL(request.url).pathname !== "/cobro") return reply(404, { error: "request" });
  if (request.headers.get("Origin") !== origin) return reply(403, { error: "request" });

  const raw = await request.text();
  if (raw.length > MAX_BODY) return reply(413, { error: "request" });
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return reply(400, { error: "request" });
  }

  const shipping = Number.parseInt(env.ENVIO_CENTAVOS ?? "", 10);
  const result = prepareCobro(body, {
    // "static" = solo precios confirmados; la muestra nunca se cobra.
    catalog: buildStaticCatalog("static"),
    site,
    shippingCents: Number.isInteger(shipping) && shipping >= 0 ? shipping : null,
    now: new Date(),
  });
  if (!result.ok) return reply(result.error === "request" ? 400 : 409, { error: result.error });

  try {
    const { session, coupon } = result.cobro;
    if (coupon) {
      const created = await stripe("coupons", coupon, env.STRIPE_SECRET_KEY, fetcher);
      session.set("discounts[0][coupon]", String(created.id));
    }
    const { url } = await stripe("checkout/sessions", session, env.STRIPE_SECRET_KEY, fetcher);
    return reply(200, { url });
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Error al crear el cobro");
    return reply(502, { error: "network" });
  }
}

const worker = { fetch: (request: Request, env: Env) => handle(request, env) };
export default worker;
