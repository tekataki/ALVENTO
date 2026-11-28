import { expect, test } from "@playwright/test";
import { cartCount, openWithoutIntro, waitForHydration } from "./helpers";

test.describe("Recorrido de compra", () => {
  test.beforeEach(async ({ page }) => {
    await openWithoutIntro(page, "");
    await waitForHydration(page);
  });

  test("del hero al catálogo y vista rápida con dos tallas", async ({ page }) => {
    await page.getByTestId("hero-cta").click();
    await expect(page.locator("#coleccion")).toBeInViewport();

    await page.getByRole("button", { name: "Vista rápida: Hoodie Estructura 01, Negro" }).click();
    const quick = page.getByTestId("quick-view");
    await expect(quick.getByRole("heading", { name: "Hoodie Estructura 01" })).toBeVisible();

    // Sin talla no se añade: se pide elegir y el foco va a las tallas.
    await quick.getByTestId("add-to-cart").click();
    await expect(quick.getByText("Elige una talla para continuar.")).toBeVisible();

    // Talla agotada: imposible de elegir y con motivo visible.
    await expect(quick.getByTestId("size-S")).toBeDisabled();
    await expect(quick.getByText("Agotado").first()).toBeVisible();

    await quick.getByTestId("size-M").check();
    await quick.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);

    await quick.getByTestId("size-L").check();
    await quick.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(2);

    await page.keyboard.press("Escape");
    await expect(quick).not.toHaveAttribute("open", "");
    // El foco regresa al botón que abrió la vista rápida.
    await expect(page.getByRole("button", { name: "Vista rápida: Hoodie Estructura 01, Negro" })).toBeFocused();
  });

  test("ficha: el color cambia foto, URL y tallas válidas; el carrito persiste al recargar", async ({ page }) => {
    await page.goto("tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    await page.getByRole("radio", { name: "Gris jaspe" }).check();
    await expect(page).toHaveURL(/\/tienda\/hoodie-estructura-01\/gris-jaspe\/$/);
    await expect(page.locator("[data-gallery-main]").first()).toHaveAttribute("src", /hoodie-gris-frente/);
    await expect(page.getByTestId("size-XL")).toBeDisabled();

    await page.getByTestId("size-L").check();
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    // Solo queda 1 pieza: ya no se puede añadir otra.
    await expect(page.getByTestId("add-to-cart")).toBeDisabled();

    await page.reload();
    await waitForHydration(page);
    await expect.poll(() => cartCount(page)).toBe(1);
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");
    await expect(panel.getByText("Gris jaspe · Talla L")).toBeVisible();
    await expect(panel.getByTestId("cart-subtotal")).toHaveText("$1,290");
  });

  test("carrito: aumentar, reducir, eliminar, deshacer y vaciar", async ({ page }) => {
    await page.goto("tienda/hoodie-estructura-01/negro/");
    await waitForHydration(page);
    await page.getByTestId("size-M").check();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");
    const line = panel.getByTestId("cart-line").first();

    await line.getByRole("button", { name: /Agregar una pieza/ }).click();
    await expect(line.getByTestId("line-qty")).toHaveText("2");
    await expect(panel.getByTestId("cart-subtotal")).toHaveText("$2,580");
    // Tope de existencias (2).
    await expect(line.getByRole("button", { name: /Agregar una pieza/ })).toBeDisabled();

    await line.getByRole("button", { name: /Quitar una pieza/ }).click();
    await expect(line.getByTestId("line-qty")).toHaveText("1");

    await line.getByRole("button", { name: /^Eliminar/ }).click();
    await expect(panel.getByText("Tu carrito está vacío.")).toBeVisible();
    await panel.getByRole("button", { name: "Deshacer" }).click();
    await expect(panel.getByTestId("cart-line")).toHaveCount(1);

    // Volver a comprar la misma variante suma en la misma línea.
    await page.keyboard.press("Escape");
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(2);
  });

  test("precio por confirmar: no se puede pedir", async ({ page }) => {
    await page.goto("tienda/pants-estructura-01/");
    await waitForHydration(page);
    await expect(page.getByTestId("product-price")).toHaveText("Precio por confirmar");
    await expect(page.getByRole("button", { name: "Precio por confirmar" })).toBeDisabled();
  });

  test("salida: sin WhatsApp confirmado se copia el resumen", async ({ page, context, browserName }) => {
    test.skip(browserName !== "chromium", "permisos de portapapeles de Chromium/Edge");
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    await page.getByTestId("size-L").check();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");
    await expect(panel.getByTestId("whatsapp-checkout")).toHaveCount(0);
    await expect(panel.getByText(/WhatsApp se activa cuando ALVENTO confirme/)).toBeVisible();
    await panel.getByTestId("copy-summary").click();
    await expect(panel.getByTestId("copy-summary")).toHaveText(/Resumen copiado/);
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("Hoodie Estructura 01 — Negro, talla L × 1 = $1,290 · D1-HOODIEES-NEG-L");
    expect(text).toContain("Envío: por calcular");
    expect(text).toMatch(/Referencia: ALV-[2-9A-HJ-NP-Z]{6}/);
  });

  test("la sección Carrito del pie comparte estado con el panel", async ({ page }) => {
    await page.goto("#carrito");
    await waitForHydration(page);
    const section = page.getByTestId("cart-section");
    await expect(section.getByText("Tu carrito está vacío.")).toBeVisible();
    await expect(section.getByRole("link", { name: /Ver colección/ })).toBeVisible();

    await page.goto("tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    await page.getByTestId("size-M").check();
    await page.getByTestId("add-to-cart").click();
    await page.goto("#carrito");
    await waitForHydration(page);
    await expect(section.getByTestId("cart-section-units")).toHaveText("1 pieza");
    await expect(section.getByTestId("cart-section-subtotal")).toHaveText("$1,290");
    await section.getByTestId("cart-section-edit").click();
    await expect(page.getByTestId("cart-panel").getByTestId("cart-line")).toHaveCount(1);
  });

  test("solo un panel modal a la vez y el fondo queda inerte", async ({ page }) => {
    await page.getByRole("button", { name: "Vista rápida: Hoodie Estructura 01, Gris jaspe" }).click();
    await expect(page.getByTestId("quick-view")).toHaveAttribute("open", "");
    await page.getByTestId("quick-view").getByRole("button", { name: "Guía de tallas" }).click();
    await expect(page.getByTestId("size-guide")).toHaveAttribute("open", "");
    await expect(page.getByTestId("quick-view")).not.toHaveAttribute("open", "");
    await expect(page.getByTestId("size-guide").getByRole("row", { name: /Hombros/ }).getByRole("cell", { name: "58 cm" })).toBeVisible();
    // Al cerrar la guía se vuelve a la vista rápida.
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("quick-view")).toHaveAttribute("open", "");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });
});
