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
    await expect(card.getByTestId("card-size-XL")).toHaveAccessibleName("Talla XL, agotada");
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

  test("la prenda se gira: con un toque se voltea y con las flechas avanza de a poco", async ({ page }) => {
    await openWithoutIntro(page, "#prendas");
    await waitForHydration(page);
    const turn = page.locator("#prendas").getByTestId("turn-btn").first();
    await expect(turn).toHaveAccessibleName(/Ver (espalda|frente): Hoodie Estructura 01, Negro/);
    // Los cuadros de la vuelta bajan solos cuando la prenda se ve, y da una vuelta de presentación.
    await expect.poll(() => page.locator("#prendas [data-modo]").first().getAttribute("data-modo"), { timeout: 15_000 }).toBe("cuadros");
    await expect.poll(() => page.locator("#prendas [data-modo]").first().getAttribute("data-modo"), { timeout: 15_000 }).toBe("foto");
    await turn.focus();
    await page.keyboard.press("Enter");
    await expect(turn).toHaveAccessibleName("Ver frente: Hoodie Estructura 01, Negro");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => page.locator("#prendas [data-modo]").first().getAttribute("data-modo")).toBe("cuadros");
  });

  test("arrastrar la gira y no estorba para bajar la página", async ({ page }, info) => {
    test.skip(info.project.name !== "escritorio", "el gesto con dedo se prueba aparte");
    await openWithoutIntro(page, "#prendas");
    await waitForHydration(page);
    const giro = page.locator("#prendas [data-modo]").nth(1);
    await giro.scrollIntoViewIfNeeded();
    const box = (await giro.boundingBox())!;
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await page.waitForTimeout(1_500);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, { steps: 12 });
    await expect(giro).toHaveAttribute("data-agarrada", "");
    await page.mouse.up();
    await expect(giro).not.toHaveAttribute("data-agarrada", "");
  });

  test("en celular hay una prenda al frente y las demás a un toque", async ({ page }, info) => {
    test.skip(info.project.name === "escritorio", "solo celular");
    await openWithoutIntro(page, "#prendas");
    await waitForHydration(page);
    const shelf = page.locator("#prendas");
    await expect(shelf.getByTestId("product-card").filter({ visible: true })).toHaveCount(1);
    await shelf.getByRole("button", { name: "Pants Estructura 01, Negro" }).first().click();
    await expect(shelf.getByTestId("product-card").filter({ visible: true })).toContainText("Pants Estructura 01");
  });

  test("el Drop 002 se aparta ahí mismo, sin cobrar nada", async ({ page }) => {
    await openWithoutIntro(page, "#prendas-002");
    await waitForHydration(page);
    const card = page.locator("#prendas-002").getByTestId("product-card").first();
    await expect(card).toContainText("Sudadera Órbita");
    await expect(card.getByTestId("card-price")).toHaveText("Próximamente");
    await card.getByTestId("card-size-M").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    const panel = await openCart(page);
    await expect(panel.getByText("Apartados del Drop 002")).toBeVisible();
    const text = await orderText(panel);
    expect(text).toContain("Sudadera Órbita");
    expect(text).not.toMatch(/\$\d/);
  });

  test("¿cuál sale primero?: se elige una pieza y se vota por WhatsApp", async ({ page }) => {
    await openWithoutIntro(page, "#piezas-002");
    await waitForHydration(page);
    const section = page.locator("#piezas-002");
    await expect(section.getByText("Confirmada para el 002")).toBeVisible();
    await expect(section.getByTestId("apartar-btn")).toHaveAttribute("href", /#prendas-002$/);
    const cara = section.getByTestId("elige-chaqueta-piloto");
    if (await cara.isVisible()) await cara.click();
    else await section.locator("[data-persona]").nth(1).hover();
    await expect(section.getByText("En votación")).toBeVisible();
    const href = (await section.getByTestId("want-btn").getAttribute("href")) ?? "";
    expect(decodeURIComponent(href)).toContain("Voto por la Chaqueta Piloto para el Drop 002");
  });

  test("¿cuál sale primero?: al elegir a alguien, da la vuelta completa con sus cuadros", async ({ page }) => {
    await openWithoutIntro(page, "#piezas-002");
    await waitForHydration(page);
    const section = page.locator("#piezas-002");
    await section.locator("[data-tablado]").scrollIntoViewIfNeeded();
    const persona = section.locator("[data-persona]").nth(1).locator("[data-modo]");
    const cara = section.getByTestId("elige-chaqueta-piloto");
    if (await cara.isVisible()) await cara.click();
    else {
      // En compu se bajan solos al acercarse; con el mouse encima, se voltea.
      await page.waitForLoadState("networkidle");
      await section.locator("[data-persona]").nth(1).hover();
    }
    // "cuadros" = 360° de verdad (canvas); "plano" sería la foto volteada como carta.
    await expect(persona).toHaveAttribute("data-modo", "cuadros", { timeout: 10_000 });
    await expect(persona).toHaveAttribute("data-modo", "foto", { timeout: 10_000 });
  });

  test("¿cuál sale primero?: en compu el voto es de quien elegiste, aunque te muevas hasta el botón", async ({ page }, info) => {
    test.skip(info.project.name !== "escritorio", "solo con mouse");
    await openWithoutIntro(page, "#piezas-002");
    await waitForHydration(page);
    const section = page.locator("#piezas-002");
    await section.locator("[data-tablado]").evaluate((e) => window.scrollTo(0, e.getBoundingClientRect().top + window.scrollY - 76));
    for (const [i, nombre] of [[1, "Chaqueta Piloto"], [2, "Playera Hierro"], [3, "Hoodie Norte"]] as const) {
      const quien = (await section.locator("[data-persona]").nth(i).boundingBox())!;
      await page.mouse.move(quien.x + quien.width / 2, quien.y + quien.height * 0.4, { steps: 6 });
      const boton = section.getByTestId("want-btn");
      await expect(boton).toHaveAccessibleName(new RegExp(nombre));
      const b = (await boton.boundingBox())!;
      // Se ve sin tener que bajar más la página, y se llega derecho.
      expect(b.y + b.height).toBeLessThanOrEqual(page.viewportSize()!.height);
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 24 });
      await expect(boton).toHaveAccessibleName(new RegExp(nombre));
      expect(await boton.evaluate((e) => e.matches(":hover"))).toBe(true);
    }
  });

  test("¿cuál sale primero?: en celular nadie desaparece mientras baja la foto del que sigue", async ({ page }, info) => {
    test.skip(info.project.name === "escritorio", "solo celular");
    // La foto de Hierro se tarda: mientras, Órbita se queda en el escenario.
    let soltar = () => {};
    const tardada = new Promise<void>((r) => (soltar = r));
    await page.route(/giros\/persona-hierro\/(frente|espalda)-(1000|1400)\./, async (route) => {
      await tardada;
      await route.continue();
    });
    await openWithoutIntro(page, "#piezas-002");
    await waitForHydration(page);
    const section = page.locator("#piezas-002");
    const visibles = section.locator("[data-persona]").filter({ visible: true });
    await expect(visibles).toHaveCount(1);
    await section.getByTestId("elige-playera-hierro").click();
    await expect(section.getByRole("heading", { name: "Playera Hierro" })).toBeVisible();
    await expect(section.locator("[data-persona]").nth(0)).toBeVisible();
    await expect(visibles).toHaveCount(1);
    soltar();
    await expect(section.locator("[data-persona]").nth(2)).toBeVisible();
    await expect(visibles).toHaveCount(1);
  });

  test("el hero es un video mudo que se detiene fuera de la pantalla", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "el WebKit de pruebas no trae códecs de video");
    await openWithoutIntro(page);
    await waitForHydration(page);
    const video = page.getByTestId("hero-video");
    await expect(video).toHaveAttribute("data-on", "", { timeout: 15_000 });
    expect(await video.evaluate((v: HTMLVideoElement) => v.muted && v.loop && !v.paused)).toBe(true);
    await page.locator("#dudas").scrollIntoViewIfNeeded();
    await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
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
    const vacio = panel.getByTestId("cart-empty");
    await expect(vacio).toBeVisible();
    // Vacío de verdad: ni una prenda, que se confundiría con algo ya puesto.
    await expect(vacio.locator("img, [data-cutout]")).toHaveCount(0);
    await expect(vacio.getByTestId("cart-explore")).toBeVisible();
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

  test("las piezas del Drop 002 se apartan: sin precio, en su propio grupo y con su mensaje", async ({ page }) => {
    await openWithoutIntro(page, "tienda/chaqueta-piloto/");
    await waitForHydration(page);
    await expect(page.getByTestId("product-price")).toHaveText("Próximamente, en el Drop 002");
    await expect(page.getByText(/las fotos están hechas con IA/)).toBeVisible();
    await page.getByTestId("size-L").check({ force: true });
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await page.getByTestId("view-cart").click();

    const panel = page.getByTestId("cart-panel");
    await expect(panel.getByTestId("cart-reserves")).toContainText("Apartados del Drop 002");
    await expect(panel.getByTestId("cart-reserve")).toHaveCount(1);
    // Sin nada que cobrar no hay total, ciudad ni factura que preguntar.
    await expect(panel.getByTestId("cart-total")).toHaveCount(0);
    await expect(panel.getByTestId("customer-city")).toHaveCount(0);
    await expect(panel.getByTestId("invoice-toggle")).toHaveCount(0);
    await expect(panel.getByTestId("whatsapp-checkout")).toContainText("Apartar por WhatsApp");
    const text = await orderText(panel);
    expect(text).toContain("Quiero apartar:");
    expect(text).toContain("Azul · Talla L · Cant. 1");
    expect(text).toContain("avísenme cuando salga");
    expect(text).not.toMatch(/\$|Envío|Total/);
  });

  test("lo apartado viaja junto al pedido y no mueve el total", async ({ page }) => {
    await openWithoutIntro(page, "tienda/hoodie-estructura-01/negro/");
    await waitForHydration(page);
    await page.getByTestId("size-M").check({ force: true });
    await page.getByTestId("add-to-cart").click();
    await expect.poll(() => cartCount(page)).toBe(1);
    await openWithoutIntro(page, "tienda/");
    await waitForHydration(page);
    const orbita = page.getByTestId("product-card").filter({ hasText: "Sudadera Órbita" });
    await expect(orbita.getByTestId("card-price")).toHaveText("Apártala");
    await orbita.getByRole("button", { name: "Apartar talla M" }).click();
    await expect.poll(() => cartCount(page)).toBe(2);

    const panel = await openCart(page);
    await expect(panel.getByTestId("cart-line")).toHaveCount(1);
    await expect(panel.getByTestId("cart-reserve")).toHaveCount(1);
    await expect(panel.getByTestId("cart-total")).toHaveText("$1,290");
    const text = await orderText(panel);
    expect(text).toContain("Total estimado: $1,290 MXN");
    expect(text.indexOf("*Quiero apartar:*")).toBeGreaterThan(text.indexOf("Total estimado"));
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
    await expect(page.getByTestId("newsletter-code")).toContainText("VIENTO10");
    // Sin base de datos, la persona puede mandar su registro por WhatsApp.
    await expect(page.getByTestId("newsletter-whatsapp")).toHaveAttribute("href", /^https:\/\/wa\.me\/523412187008\?text=/);
    // Ya entra solo al carrito, y la celebración se quita sin estorbar.
    await expect(page.getByTestId("newsletter-applied")).toBeVisible();
    await expect(page.getByTestId("celebracion")).toHaveCount(0);
    await expect(page.getByTestId("registro-etiqueta")).toHaveAttribute("data-lado", "reverso");

    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
    expect(stored).not.toContain("prueba@alvento.mx");
    expect(stored).toContain("VIENTO10");
  });

  test("portada: el descuento va después de elegir, luego dónde poner el código y al final las dudas", async ({ page }) => {
    await openWithoutIntro(page);
    const orden = await page.evaluate(() => {
      const partes = ["#prendas", "#piezas-002", "#registro", "#equipo", "#dudas", "footer"].map((s) => document.querySelector(s));
      return partes.every((el, i) => el && (i === 0 || Boolean(partes[i - 1]!.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)));
    });
    expect(orden, "orden de los bloques").toBe(true);
  });

  test("el aviso de arriba lleva exacto al registro, aunque pase de largo por las prendas", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    await page.locator('a[href$="/#registro"]').first().click();
    const titulo = page.locator("#registro-title");
    await expect(titulo).toBeInViewport();
    // Las animaciones que se dispararon al pasar no mueven la página después.
    const lugar = () => page.locator("#registro").evaluate((el) => Math.round(el.getBoundingClientRect().top));
    await expect.poll(lugar, { timeout: 5_000 }).toBeLessThan(140);
    await page.waitForTimeout(1500);
    expect(Math.abs(await lugar())).toBeLessThan(140);
    await expect(titulo).toBeInViewport();
  });

  test("el código del correo ya aparece puesto abajo y se puede cambiar por el de un atleta", async ({ page }) => {
    await openWithoutIntro(page, "?codigo=VIENTO10");
    await waitForHydration(page);
    const equipo = page.locator("#equipo");
    await equipo.scrollIntoViewIfNeeded();
    await expect(equipo.getByTestId("equipo-applied")).toContainText("VIENTO10");
    // Se arrepiente: se queda con el que traía.
    await equipo.getByTestId("equipo-cambiar").click();
    await expect(equipo.getByTestId("equipo-input")).toBeFocused();
    await equipo.getByTestId("equipo-dejar").click();
    await expect(equipo.getByTestId("equipo-applied")).toContainText("VIENTO10");
    await expect(equipo.getByTestId("equipo-cambiar")).toBeFocused();
    // Ahora sí lo cambia.
    await equipo.getByTestId("equipo-cambiar").click();
    await equipo.getByTestId("equipo-input").fill("dali10");
    await equipo.getByTestId("equipo-apply").click();
    await expect(equipo.getByTestId("equipo-applied")).toContainText("DALI10");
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
