import { expect, test } from "@playwright/test";

const html = (page: import("@playwright/test").Page) => page.locator("html");

test.describe("Intro de ALVENTO", () => {
  test("se reproduce en el primer acceso, libera scroll y muestra la campaña", async ({ page }) => {
    await page.goto("");
    await expect(html(page)).toHaveAttribute("data-intro", "play");
    // El nombre es legible desde el primer cuadro.
    await expect(page.locator(".intro__layer--dark .intro__mark")).toBeVisible();
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 4_500 });
    await expect(page.locator(".intro")).toBeHidden();
    const overflow = await page.evaluate(() => getComputedStyle(document.documentElement).overflow);
    expect(overflow).not.toBe("hidden");
    await expect(page.getByRole("heading", { level: 1, name: /El viento marca el camino/ })).toBeVisible();
    await expect(page.getByTestId("hero-cta")).toBeVisible();
    await expect(page.locator("[data-site-header]")).toHaveCSS("opacity", "1");
  });

  test("Escape la salta de inmediato", async ({ page }) => {
    await page.goto("");
    await expect(html(page)).toHaveAttribute("data-intro", "play");
    await page.keyboard.press("Escape");
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 800 });
  });

  test("el botón visible la salta", async ({ page }) => {
    await page.goto("");
    await page.getByRole("button", { name: "Saltar intro" }).click();
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 800 });
  });

  test("no se repite al volver atrás en la misma sesión", async ({ page }) => {
    await page.goto("");
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 4_500 });
    await page.getByTestId("hero-cta").click();
    await page.goto("tienda/");
    await page.goBack();
    await expect(html(page)).not.toHaveAttribute("data-intro", "play");
    await page.reload();
    await expect(html(page)).not.toHaveAttribute("data-intro", "play");
  });

  test("se omite con un ancla de compra o en una página interna", async ({ page }) => {
    await page.goto("#carrito");
    await expect(html(page)).not.toHaveAttribute("data-intro", /play|reduced/);
    await page.goto("tienda/");
    await expect(html(page)).not.toHaveAttribute("data-intro", /play|reduced/);
  });

  test("con movimiento reducido solo hay un fundido breve", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto("");
    await expect(html(page)).toHaveAttribute("data-intro", "reduced");
    await expect(page.locator(".intro__layer--light")).toBeHidden();
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 1_800 });
    await context.close();
  });

  test("sale segura aunque la foto de campaña tarde", async ({ page }) => {
    await page.route(/campana-jardin-[hv]/, async (route) => {
      await new Promise((r) => setTimeout(r, 6_000));
      await route.continue();
    });
    await page.goto("", { waitUntil: "commit" });
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 4_800 });
    await page.getByTestId("hero-cta").click();
    await expect(page.locator("#coleccion")).toBeInViewport();
  });

  test("sale segura aunque el JavaScript no cargue", async ({ page }) => {
    await page.route(/\/_next\/static\/chunks\/.*\.js$/, (route) => route.abort());
    await page.goto("", { waitUntil: "domcontentloaded" });
    await expect(html(page)).toHaveAttribute("data-intro", "play");
    await expect(html(page)).toHaveAttribute("data-intro", "done", { timeout: 6_000 });
    await expect(page.locator(".intro")).toBeHidden();
    // Sin JS el contenido sigue en el HTML estático.
    await expect(page.getByRole("heading", { level: 1, name: /El viento marca el camino/ })).toBeVisible();
  });
});
