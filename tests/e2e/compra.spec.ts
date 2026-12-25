import { expect, test, type Locator } from "@playwright/test";
import { cartCount, openCart, openWithoutIntro, waitForHydration } from "./helpers";

const WHATSAPP = "https://wa.me/523412187008?text=";

/** Texto decodificado del pedido que lleva el botón de WhatsApp del carrito. */
async function orderText(panel: Locator): Promise<string> {
  const href = (await panel.getByTestId("whatsapp-checkout").getAttribute("href")) ?? "";
  expect(href.startsWith(WHATSAPP), `href de WhatsApp: ${href.slice(0, 60)}`).toBe(true);
  // El "%" va pegado a su número con un espacio que no se parte; aquí se compara como texto normal.
  return decodeURIComponent(href.slice(WHATSAPP.length)).replaceAll("\u00a0", " ");
}

test.describe("Pedir en tres toques", () => {
  test("talla → carrito → WhatsApp", async ({ page, context }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    await page.getByTestId("hero-cta").click();
    await expect(page.locator("#prendas")).toBeInViewport();

    // 1 · Tocas tu talla y ya está en el carrito.
    const card = page.locator("#prendas").getByTestId("product-card").first();
    await expect(card.getByTestId("card-size-S")).toBeDisabled();
    await card.getByTestId("card-size-M").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await expect(page.getByTestId("toast")).toContainText("Ya está en tu carrito");

    // 2 · Lo revisas.
    await page.getByTestId("toast-view-cart").click();
    const panel = page.getByTestId("cart-panel");
    await expect(panel.getByTestId("cart-line")).toHaveCount(1);
    await expect(panel.getByTestId("cart-total")).toHaveText("$1,290");
    const text = await orderText(panel);
    expect(text).toMatch(/TICKET ALV-[2-9A-HJ-NP-Z]{6}/);
    expect(text).toContain("Hoodie Estructura 01");
    expect(text).toContain("Negro · Talla M · Cant. 1");
    expect(text).toContain("Total estimado: $1,290 MXN");

    // 3 · Lo mandas. WhatsApp se abre aparte (aquí se intercepta) y el panel dice qué falta.
    await context.route(/wa\.me|whatsapp\.com/, (route) => route.fulfill({ body: "WhatsApp" }));
    const [chat] = await Promise.all([context.waitForEvent("page"), panel.getByTestId("whatsapp-checkout").click()]);
    await chat.close();
    await expect(panel.getByTestId("cart-sent")).toBeVisible();
    await expect(panel.getByTestId("ticket-preview")).toContainText("Hoodie Estructura 01");
    // Lo que falta es enviar: el botón grande regresa al chat con el mismo mensaje.
    expect(await panel.getByTestId("sent-open").getAttribute("href")).toContain(encodeURIComponent(text.split("\n")[0]!));
    await panel.getByTestId("sent-done").click();
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect.poll(() => cartCount(page)).toBe(0);
  });

  test("una talla tocada sin querer se deshace desde el aviso", async ({ page }) => {
    await openWithoutIntro(page, "#prendas");
    await waitForHydration(page);
    const card = page.locator("#prendas").getByTestId("product-card").first();
    await expect(card.getByText("S y XL agotadas")).toBeVisible();
    await card.getByTestId("card-size-M").click();
    await card.getByTestId("card-size-M").click();
    await expect.poll(() => cartCount(page)).toBe(2);
    await page.getByTestId("toast-undo").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await expect(page.getByTestId("toast")).toHaveCount(0);
    await card.getByTestId("card-size-L").click();
    await page.getByTestId("toast-undo").click();
    await expect.poll(() => cartCount(page)).toBe(1);
  });

  test("la prenda se da la vuelta y se puede ver puesta", async ({ page }) => {
    await openWithoutIntro(page, "#prendas");
    await waitForHydration(page);
    const card = page.locator("#prendas").getByTestId("product-card").nth(1);
    await card.scrollIntoViewIfNeeded();
    const turn = card.getByTestId("turn-btn");
    await expect(turn).toHaveAccessibleName(/Ver (espalda|frente): Hoodie Estructura 01, Gris jaspe/);
    await page.getByTestId("view-ella").click();
    await expect(page.getByTestId("view-ella")).toHaveAttribute("aria-pressed", "true");
    await expect(card.locator("[data-media-id], img").last()).toBeVisible();
    await expect(turn).toHaveCount(0);
    await page.getByTestId("view-prenda").click();
    await expect(turn).toBeVisible();
  });

  test("el conjunto completo agrega las dos prendas", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    await page.getByTestId("fit-add").click();
    await expect(page.getByText("Falta la talla de tu hoodie.")).toBeVisible();
    await page.getByTestId("fit-hoodie-L").click();
    await page.getByTestId("fit-pants-M").click();
    await page.getByTestId("fit-add").click();
    await expect.poll(() => cartCount(page)).toBe(2);
    await page.getByTestId("fit-cart").click();
    await expect(page.getByTestId("cart-panel").getByTestId("cart-line")).toHaveCount(2);
  });

  test("tocar una prenda en la foto del hero abre su talla", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    const spot = page.getByTestId("hero-spot").first();
    await spot.click();
    const quick = page.getByTestId("quick-view");
    await expect(quick.getByRole("heading", { name: "Hoodie Estructura 01" })).toBeVisible();
    await quick.getByTestId("add-to-cart").click();
    await expect(quick.getByText("Primero elige tu talla.")).toBeVisible();
    await quick.getByTestId("size-L").check({ force: true });
    await quick.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await expect(quick.getByTestId("view-cart")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(quick).not.toHaveAttribute("open", "");
    await expect(spot).toBeFocused();
  });
});

test.describe("Carrito", () => {
  test.beforeEach(async ({ page }) => {
    await openWithoutIntro(page, "tienda/hoodie-estructura-01/negro/");
    await waitForHydration(page);
    await page.getByTestId("size-M").check({ force: true });
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
  });

  test("cantidad, talla, quitar y deshacer; se recuerda al recargar", async ({ page }) => {
    const panel = await openCart(page);
    const line = panel.getByTestId("cart-line").first();
    await line.getByTestId("line-inc").click();
    await expect(line.getByTestId("line-qty")).toHaveText("2");
    await expect(panel.getByTestId("cart-subtotal")).toHaveText("$2,580");
    // Tope de existencias.
    await expect(line.getByTestId("line-inc")).toBeDisabled();
    await expect(line.getByText("Solo quedan 2.")).toBeVisible();
    await line.getByTestId("line-dec").click();
    await expect(line.getByTestId("line-qty")).toHaveText("1");

    await line.getByTestId("line-size").selectOption({ label: "L" });
    expect(await orderText(panel)).toContain("Negro · Talla L · Cant. 1");

    await line.getByTestId("line-remove").click();
    await expect(panel.getByTestId("cart-empty")).toBeVisible();
    await panel.getByRole("button", { name: "Deshacer" }).click();
    await expect(panel.getByTestId("cart-line")).toHaveCount(1);

    await page.reload();
    await waitForHydration(page);
    await expect.poll(() => cartCount(page)).toBe(1);
  });

  test("completa el conjunto con un toque", async ({ page }) => {
    const panel = await openCart(page);
    await panel.getByTestId("fit-cart-M").click();
    await expect(panel.getByTestId("cart-line")).toHaveCount(2);
    await expect(panel.getByTestId("fit-suggestion")).toHaveCount(0);
    // El pants todavía no tiene precio: se pide por cotizar y nunca se inventa un total.
    await expect(panel.getByTestId("cart-quote-units")).toContainText("1 pieza");
    const text = await orderText(panel);
    expect(text).toContain("Pants Estructura 01");
    expect(text).toContain("Precio por cotizar");
    expect(text).toContain("*Total: se confirma con la cotización y el envío*");
  });

  test("código de atleta, datos de entrega y factura viajan en el pedido y no se guardan", async ({ page }) => {
    const panel = await openCart(page);
    await panel.getByTestId("promo-input").fill("GRATIS100");
    await panel.getByTestId("promo-apply").click();
    await expect(panel.getByTestId("promo-error")).toContainText("Ese código no existe.");

    await panel.getByTestId("promo-input").fill("dalí10");
    await panel.getByTestId("promo-apply").click();
    await expect(panel.getByTestId("promo-chip")).toContainText("DALI10");
    await expect(panel.getByTestId("promo-applied")).toContainText("Apoyas a Dalí.");
    await expect(panel.getByTestId("cart-discount")).toContainText("−$129");
    await expect(panel.getByTestId("cart-total")).toHaveText("$1,161");

    await panel.getByTestId("customer-name").fill("Aisha");
    await panel.getByTestId("customer-city").fill("Ciudad Guzmán");
    await panel.getByTestId("invoice-toggle").click();
    await expect(panel.getByTestId("invoice-toggle")).toHaveAttribute("aria-checked", "true");

    const text = await orderText(panel);
    expect(text).toContain("Soy Aisha y quiero hacer este pedido:");
    expect(text).toContain("Código de atleta DALI10 (Dalí) −10 %: −$129");
    expect(text).toContain("Ciudad: Ciudad Guzmán");
    expect(text).toContain("Necesito factura");

    // Se recuerda el código; el nombre y la ciudad, nunca.
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(stored).toContain("DALI10");
    expect(stored).not.toMatch(/Aisha|Guzm/);

    await panel.getByTestId("promo-remove").click();
    await expect(panel.getByTestId("cart-discount")).toHaveCount(0);
  });

  test("sin cobro conectado no aparece el botón de tarjeta", async ({ page }) => {
    const panel = await openCart(page);
    await expect(panel.getByTestId("whatsapp-checkout")).toBeVisible();
    await expect(panel.getByTestId("card-checkout")).toHaveCount(0);
  });
});

test.describe("Atletas", () => {
  test("el enlace de un atleta aplica su código solo y deja limpia la dirección", async ({ page }) => {
    await openWithoutIntro(page, "?atleta=dali10");
    await expect(page.getByTestId("toast")).toContainText("DALI10");
    await expect(page.getByTestId("toast")).toContainText("Apoyas a Dalí");
    await expect(page).not.toHaveURL(/atleta=/);
    await expect(page.getByTestId("equipo-applied")).toContainText("DALI10");
  });

  test("un código que no existe avisa y no descuenta", async ({ page }) => {
    await openWithoutIntro(page, "?atleta=NOEXISTE");
    await expect(page.getByTestId("toast")).toContainText("Ese código no existe");
    await page.getByTestId("equipo-input").fill("tampoco");
    await page.getByTestId("equipo-apply").click();
    await expect(page.getByText("Ese código no existe. Revísalo con quien te lo pasó.")).toBeVisible();
    await page.getByTestId("equipo-input").fill("DALI10");
    await page.getByTestId("equipo-apply").click();
    await expect(page.getByTestId("equipo-applied")).toBeVisible();
  });
});

test.describe("Ficha", () => {
  test("el color cambia la prenda, la dirección y las tallas; hay guía de tallas", async ({ page }) => {
    await openWithoutIntro(page, "tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    await page.getByRole("radio", { name: "Gris jaspe" }).check({ force: true });
    await expect(page).toHaveURL(/\/tienda\/hoodie-estructura-01\/gris-jaspe\/$/);
    await expect(page.getByTestId("escenario").first().getByRole("img", { name: /gris/i }).first()).toBeAttached();
    await expect(page.getByTestId("size-XL")).toBeDisabled();
    await page.getByTestId("size-L").check({ force: true });
    await expect(page.getByText("Queda 1 pieza.")).toBeVisible();

    await page.getByRole("button", { name: "Guía de tallas" }).click();
    const guide = page.getByTestId("size-guide");
    await expect(guide.getByRole("row", { name: /Hombros/ })).toContainText("58 cm");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("las piezas del Drop 002 no se venden: se apartan con «Avísame cuando salga»", async ({ page }) => {
    await openWithoutIntro(page, "tienda/chaqueta-piloto/");
    await waitForHydration(page);
    await expect(page.getByTestId("product-price")).toHaveText("Próximamente, en el Drop 002");
    await expect(page.getByTestId("add-to-cart")).toHaveCount(0);
    await page.getByTestId("size-L").check({ force: true });
    const href = (await page.locator("section[aria-label=Comprar]").getByTestId("want-btn").getAttribute("href")) ?? "";
    expect(decodeURIComponent(href)).toContain("del Drop 002: Chaqueta Piloto (azul), talla L");
    await expect(page.getByText(/las fotos están hechas con IA/)).toBeVisible();
  });
});

test.describe("Menú, registro y contacto", () => {
  test("el menú abre, Escape lo cierra y un enlace navega", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    const toggle = page.getByTestId("menu-toggle");
    await toggle.click();
    const menu = page.getByTestId("story-menu");
    await expect(menu).toHaveAttribute("open", "");
    for (const label of ["Tienda", "Drop 002", "Cómo se pide", "Atletas", "Fotos", "Nuestra historia", "Dudas"]) {
      await expect(menu.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(toggle).toBeFocused();

    await toggle.click();
    await menu.getByTestId("menu-link-tienda").click();
    await expect(page).toHaveURL(/\/tienda\/$/);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("registro: el correo voltea la etiqueta, da el código y no se guarda", async ({ page }) => {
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
    // Sin base de datos, la persona puede mandar su registro por WhatsApp.
    await expect(page.getByTestId("newsletter-whatsapp")).toHaveAttribute("href", /^https:\/\/wa\.me\/523412187008\?text=/);
    await page.getByTestId("newsletter-apply").click();
    await expect(page.getByTestId("newsletter-applied")).toBeVisible();

    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(stored).not.toContain("prueba@alvento.mx");
    expect(stored).toContain("VIENTO15");
  });

  test("dudas y pie: WhatsApp, redes oficiales y firma", async ({ page }) => {
    await openWithoutIntro(page, "#dudas");
    await waitForHydration(page);
    const section = page.locator("#dudas");
    await expect(section.getByTestId("contact-whatsapp")).toContainText("341 218 7008");
    await section.getByText("¿Cómo pago?").click();
    await expect(section.getByText(/En esta página no pagas nada/)).toBeVisible();
    await expect(section.locator('a[href="https://www.instagram.com/alejandrodali_/"]')).toBeVisible();
    await expect(section.locator('a[href="https://www.tiktok.com/@7_wndal1"]')).toBeVisible();
    await expect(section.getByText("TikTok de Dalí")).toBeVisible();
    await expect(section.locator('a[href="https://www.youtube.com/@7_wndal1"]')).toBeVisible();
    await expect(page.getByTestId("footer-signature")).toHaveText("Hecho por Alejandro Dalí");
  });
});
