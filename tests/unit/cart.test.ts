import { describe, expect, it } from "vitest";
import { buildStaticCatalog } from "@/lib/catalog/static-source";
import {
  cartReducer,
  parseStoredCart,
  reconcileCart,
  resolveCart,
  serializeCart,
  type CartLine,
  type CartState,
} from "@/lib/cart/cart";
import { formatMXN } from "@/lib/money";

const catalog = buildStaticCatalog("sample");
const blackM = "prd_hoodie_estructura_01__negro__m";
const blackL = "prd_hoodie_estructura_01__negro__l";
const blackXL = "prd_hoodie_estructura_01__negro__xl";
const grayM = "prd_hoodie_estructura_01__gris-jaspe__m";
const pantsM = "prd_pants_estructura_01__negro__m";

const empty: CartState = { lines: [] };
const add = (state: CartState, variantId: string, quantity = 1, max = 2) =>
  cartReducer(state, { type: "add", variantId, quantity, max, priceCents: 129000, now: 1 });

describe("cartReducer", () => {
  it("separa colores y tallas en líneas distintas", () => {
    let s = add(empty, blackM);
    s = add(s, blackL);
    s = add(s, grayM, 1, 1);
    expect(s.lines.map((l) => l.variantId)).toEqual([blackM, blackL, grayM]);
  });

  it("suma la misma variante en una sola línea y respeta el tope", () => {
    let s = add(empty, blackM);
    s = add(s, blackM);
    s = add(s, blackM); // tope 2
    expect(s.lines).toHaveLength(1);
    expect(s.lines[0]!.quantity).toBe(2);
  });

  it("cambia, reduce a cero (elimina) y restaura en su lugar", () => {
    let s = add(add(empty, blackM), blackL);
    s = cartReducer(s, { type: "set", variantId: blackM, quantity: 2, max: 2 });
    expect(s.lines[0]!.quantity).toBe(2);
    const removed = s.lines[0]!;
    s = cartReducer(s, { type: "set", variantId: blackM, quantity: 0, max: 2 });
    expect(s.lines.map((l) => l.variantId)).toEqual([blackL]);
    s = cartReducer(s, { type: "restore", line: removed, index: 0 });
    expect(s.lines.map((l) => l.variantId)).toEqual([blackM, blackL]);
  });

  it("cambia de talla sin perder su lugar y junta las repetidas", () => {
    let s = add(add(add(empty, blackM), grayM, 1, 1), pantsM);
    const placed = s.lines[0]!.addedAt;
    s = cartReducer(s, { type: "swap", from: blackM, to: blackL, max: 2, priceCents: 129000 });
    expect(s.lines.map((l) => l.variantId)).toEqual([blackL, grayM, pantsM]);
    expect(s.lines[0]!.addedAt).toBe(placed);
    // Si la talla nueva ya estaba, queda un solo renglón con el tope de existencias.
    s = add(s, blackM, 2);
    s = cartReducer(s, { type: "swap", from: blackM, to: blackL, max: 2, priceCents: 129000 });
    expect(s.lines.filter((l) => l.variantId === blackL)).toHaveLength(1);
    expect(s.lines.find((l) => l.variantId === blackL)!.quantity).toBe(2);
    expect(s.lines.some((l) => l.variantId === blackM)).toBe(false);
    // Sin lugar en la talla nueva, no se mueve nada.
    expect(cartReducer(s, { type: "swap", from: grayM, to: blackXL, max: 0, priceCents: 129000 })).toBe(s);
  });

  it("no añade si no hay existencias", () => {
    expect(add(empty, blackXL, 1, 0).lines).toHaveLength(0);
  });
});

describe("persistencia", () => {
  it("serializa y recupera solo líneas válidas", () => {
    const lines: CartLine[] = [{ variantId: blackM, quantity: 2, seenPriceCents: 129000, addedAt: 5 }];
    expect(parseStoredCart(serializeCart(lines))).toEqual(lines);
    expect(parseStoredCart("{roto")).toEqual([]);
    expect(parseStoredCart(JSON.stringify({ v: 1, lines: [{ variantId: blackM, quantity: -1 }, { quantity: 2 }] }))).toEqual([]);
    expect(parseStoredCart(JSON.stringify({ v: 2, lines }))).toEqual([]);
  });

  it("no guarda datos personales", () => {
    const raw = serializeCart([{ variantId: blackM, quantity: 1, seenPriceCents: 129000, addedAt: 1 }]);
    expect(Object.keys(JSON.parse(raw).lines[0]).sort()).toEqual(["addedAt", "quantity", "seenPriceCents", "variantId"]);
  });
});

describe("resolución y reconciliación", () => {
  it("calcula subtotal en centavos; una prenda sin precio se pide por cotizar", () => {
    const lines: CartLine[] = [
      { variantId: blackM, quantity: 2, seenPriceCents: 129000, addedAt: 1 },
      { variantId: pantsM, quantity: 1, seenPriceCents: null, addedAt: 2 }, // precio pendiente
    ];
    const cart = resolveCart(lines, catalog, true);
    expect(cart.subtotalCents).toBe(258000);
    expect(cart.units).toBe(3);
    expect(cart.readyUnits).toBe(3);
    expect(cart.quoteUnits).toBe(1);
    expect(cart.lines[1]).toMatchObject({ state: "ok", quote: true, unitPriceCents: null, lineTotalCents: null });
  });

  it("ajusta cantidades al stock y avisa cambios de precio", () => {
    const lines: CartLine[] = [
      { variantId: grayM, quantity: 3, seenPriceCents: 119000, addedAt: 1 },
      { variantId: "variante-que-ya-no-existe", quantity: 1, seenPriceCents: 1, addedAt: 2 },
    ];
    const { lines: next, notices } = reconcileCart(lines, catalog, true, formatMXN);
    expect(next).toEqual([{ variantId: grayM, quantity: 1, seenPriceCents: 129000, addedAt: 1 }]);
    expect(notices.map((n) => n.id)).toEqual([`clamp:${grayM}`, `price:${grayM}`, "missing:variante-que-ya-no-existe"]);
  });

  it("conserva una variante agotada sin contarla", () => {
    const lines: CartLine[] = [{ variantId: blackXL, quantity: 1, seenPriceCents: 129000, addedAt: 1 }];
    const { lines: next, notices } = reconcileCart(lines, catalog, true, formatMXN);
    expect(next).toHaveLength(1);
    expect(notices[0]!.message).toContain("se agotó");
    expect(resolveCart(next, catalog, true).subtotalCents).toBe(0);
  });

  it("en producción un precio de referencia no se muestra: la prenda se cotiza", () => {
    const lines: CartLine[] = [{ variantId: blackM, quantity: 1, seenPriceCents: 129000, addedAt: 1 }];
    const cart = resolveCart(lines, catalog, false);
    expect(cart.lines[0]).toMatchObject({ state: "ok", quote: true, unitPriceCents: null });
    expect(cart.subtotalCents).toBe(0);
    const { notices } = reconcileCart(lines, catalog, false, formatMXN);
    expect(notices.map((n) => n.id)).toEqual([`quote:${blackM}`]);
  });
});
