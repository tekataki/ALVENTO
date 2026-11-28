import { expect, test, type Page } from "@playwright/test";
import { cartCount, openWithoutIntro, waitForHydration } from "./helpers";

const WHATSAPP = "https://wa.me/523412187008?text=";

/** Texto decodificado del ticket que lleva el botón de WhatsApp del carrito. */
async function ticketFromCheckout(page: Page): Promise<string> {
  const href = (await page.getByTestId("cart-panel").getByTestId("whatsapp-checkout").getAttribute("href")) ?? "";
  expect(href.startsWith(WHATSAPP), `href de WhatsApp: ${href.slice(0, 60)}`).toBe(true);
  return decodeURIComponent(href.slice(WHATSAPP.length));
}

test.describe("Recorrido de compra", () => {
  test.beforeEach(async ({ page }) => {
    await openWithoutIntro(page, "");
    await waitForHydration(page);
  });

  test("del hero a las prendas y vista rápida con dos tallas", async ({ page }) => {
    await page.getByTestId("hero-cta").click();
    await expect(page.locator("#prendas")).toBeInViewport();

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

  test("prenda sin precio confirmado: se pide por cotizar", async ({ page }) => {
    await page.goto("tienda/pants-estructura-01/");
    await waitForHydration(page);
    await expect(page.getByTestId("product-price")).toHaveText(/Por cotizar/);
    await expect(page.getByText("El precio se confirma por WhatsApp").first()).toBeVisible();
    await page.getByTestId("size-M").check();
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");
    await expect(panel.getByTestId("cart-line").getByText("Por cotizar").first()).toBeVisible();
    await expect(panel.getByTestId("cart-quote-units")).toBeVisible();
    const ticket = await ticketFromCheckout(page);
    expect(ticket).toContain("Pants Estructura 01");
    expect(ticket).toContain("Precio por cotizar");
  });

  test("salida: el pedido se envía por WhatsApp con el ticket, y se puede copiar", async ({ page, context, browserName }) => {
    await page.goto("tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    await page.getByTestId("size-L").check();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");
    const checkout = panel.getByTestId("whatsapp-checkout");
    await expect(checkout).toBeVisible();
    await expect(checkout).toHaveAttribute("target", "_blank");
    await expect(checkout).toHaveAccessibleName(/Enviar pedido por WhatsApp/);

    const ticket = await ticketFromCheckout(page);
    expect(ticket).toMatch(/TICKET ALV-[2-9A-HJ-NP-Z]{6}/);
    expect(ticket).toContain("Hoodie Estructura 01");
    expect(ticket).toContain("Negro · Talla L · Cant. 1");
    expect(ticket).toContain("SKU D1-HOODIEES-NEG-L");
    expect(ticket).toContain("Subtotal: $1,290 MXN");
    expect(ticket).toContain("Envío: por calcular");
    expect(ticket).toContain("Total estimado: $1,290 MXN");
    expect(ticket).toContain("Factura: no la necesito.");

    // "Ver ticket" muestra exactamente lo que se envía.
    await panel.getByTestId("ticket-toggle").click();
    await expect(panel.getByTestId("ticket-preview")).toContainText("Hoodie Estructura 01");

    if (browserName === "chromium") {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await panel.getByTestId("copy-ticket").click();
      await expect(panel.getByTestId("copy-ticket")).toContainText(/Ticket copiado/);
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      // Windows convierte los saltos de línea del portapapeles a CRLF.
      expect(copied.replace(/\r\n/g, "\n")).toBe(ticket);
    }
  });

  test("cupón VIENTO15 y factura viajan en el ticket", async ({ page }) => {
    await page.goto("tienda/hoodie-estructura-01/negro/");
    await waitForHydration(page);
    await page.getByTestId("size-M").check();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("header-cart").click();
    const panel = page.getByTestId("cart-panel");

    // Cupón inexistente: error claro.
    await panel.getByTestId("promo-toggle").click();
    await panel.getByTestId("promo-input").fill("GRATIS100");
    await panel.getByTestId("promo-apply").click();
    await expect(panel.getByTestId("promo-error")).toContainText("Ese cupón no existe.");

    await panel.getByTestId("promo-input").fill("viento15");
    await panel.getByTestId("promo-apply").click();
    await expect(panel.getByTestId("promo-chip")).toContainText("VIENTO15");
    await expect(panel.getByTestId("cart-discount")).toContainText("−$193.50");
    await expect(panel.getByTestId("cart-total")).toHaveText("$1,096.50");

    await panel.getByTestId("invoice-toggle").click();
    await expect(panel.getByTestId("invoice-toggle")).toHaveAttribute("aria-checked", "true");

    const ticket = await ticketFromCheckout(page);
    expect(ticket).toContain("Descuento VIENTO15 (−15 %): −$193.50");
    expect(ticket).toContain("Total estimado: $1,096.50 MXN");
    expect(ticket).toContain("Necesito factura");

    // El cupón se recuerda (solo el código), el correo nunca.
    const stored = await page.evaluate(() => JSON.stringify(localStorage));
    expect(stored).toContain("VIENTO15");
    expect(stored).not.toMatch(/@/);

    await panel.getByTestId("promo-remove").click();
    await expect(panel.getByTestId("cart-discount")).toHaveCount(0);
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
    await expect(section.getByTestId("cart-section-whatsapp")).toHaveAttribute("href", new RegExp(`^${WHATSAPP.replace(/[.?]/g, "\\$&")}`));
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

test.describe("Menú, registro y contacto", () => {
  test("el menú abre con las categorías y la historia, Escape lo cierra y un enlace navega", async ({ page }) => {
    await openWithoutIntro(page, "");
    await waitForHydration(page);
    const toggle = page.getByTestId("menu-toggle");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    const menu = page.getByTestId("story-menu");
    await expect(menu).toHaveAttribute("open", "");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    for (const label of ["Toda la colección", "Hoodies", "Pants", "Para ella", "Para él", "Drops", "Nuestra historia"]) {
      await expect(menu.getByRole("link", { name: new RegExp(label) }).first()).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(toggle).toBeFocused();

    await toggle.click();
    await menu.getByTestId("menu-link-ella").click();
    await expect(page).toHaveURL(/\/tienda\/\?para=ella/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(page.getByTestId("edit-note")).toContainText(/en ella/);
  });

  test("registro: el correo da el código del 15 % y se aplica al carrito sin guardarse", async ({ page }) => {
    await openWithoutIntro(page, "#registro");
    await waitForHydration(page);
    const form = page.getByTestId("newsletter-form");
    await form.getByTestId("newsletter-email").fill("correo-no-valido");
    await form.getByTestId("newsletter-submit").click();
    await expect(page.getByTestId("newsletter-error").first()).toBeVisible();

    await form.getByTestId("newsletter-email").fill("prueba@alvento.mx");
    await form.getByTestId("newsletter-consent").check();
    await form.getByTestId("newsletter-submit").click();
    await expect(page.getByTestId("newsletter-code")).toContainText("VIENTO15");
    // Sin Supabase, la persona puede confirmar su registro por WhatsApp.
    await expect(page.getByTestId("newsletter-whatsapp")).toHaveAttribute("href", /^https:\/\/wa\.me\/523412187008\?text=/);
    await page.getByTestId("newsletter-apply").click();
    await expect(page.getByTestId("newsletter-applied")).toBeVisible();

    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(stored).not.toContain("prueba@alvento.mx");
    expect(stored).toContain("VIENTO15");
  });

  test("contacto y pie: WhatsApp, redes oficiales y firma", async ({ page }) => {
    await openWithoutIntro(page, "#contacto");
    await waitForHydration(page);
    const contact = page.getByTestId("contact");
    await expect(contact.getByTestId("contact-whatsapp")).toBeVisible();
    await expect(contact.getByText("341 218 7008").first()).toBeVisible();
    await expect(contact.locator('a[href="https://www.instagram.com/7_wndal1/"]').first()).toBeVisible();
    await expect(contact.locator('a[href="https://www.tiktok.com/@alvento.com"]').first()).toBeVisible();
    await expect(contact.locator('a[href="https://www.youtube.com/@7_wndal1"]').first()).toBeVisible();
    await expect(page.getByTestId("footer-signature")).toHaveText("Hecho por Alejandro Dali");
  });
});
