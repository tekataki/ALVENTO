import { expect, test } from "@playwright/test";
import { noHorizontalOverflow, openWithoutIntro, waitForHydration } from "./helpers";

const PAGES = [
  "",
  "tienda/",
  "tienda/hoodie-estructura-01/",
  "tienda/pants-estructura-01/gris-jaspe/",
  "historia/",
  "drops/",
  "drops/drop-002/",
  "tienda/chaqueta-piloto/",
  "lookbook/",
];
const WIDTHS = [320, 390, 768, 1440, 2560];

test.describe("Responsive sin desborde horizontal", () => {
  for (const width of WIDTHS) {
    test(`${width}px`, async ({ page }, info) => {
      test.skip(info.project.name !== "escritorio", "una sola pasada por ancho");
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 });
      for (const path of PAGES) {
        await openWithoutIntro(page, path);
        await waitForHydration(page);
        await noHorizontalOverflow(page);
      }
    });
  }
});

test.describe("Accesibilidad básica", () => {
  test("salto al contenido, un h1 por página e imágenes con texto alternativo", async ({ page, browserName }) => {
    for (const path of PAGES) {
      await openWithoutIntro(page, path);
      await expect(page.locator("h1")).toHaveCount(1);
      const missingAlt = await page.locator("img:not([alt])").count();
      expect(missingAlt, `imágenes sin alt en /${path}`).toBe(0);
    }
    // Safari no recorre los enlaces con Tab si la persona no lo activa en sus ajustes.
    if (browserName === "webkit") return;
    await openWithoutIntro(page, "tienda/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Saltar al contenido" })).toBeFocused();
  });

  test("controles principales con área táctil cómoda (≥ 44 px)", async ({ page }) => {
    await openWithoutIntro(page, "tienda/hoodie-estructura-01/");
    await waitForHydration(page);
    const targets = [
      page.getByTestId("header-cart"),
      page.getByTestId("add-to-cart"),
      page.getByTestId("size-M").locator(".."),
      page.getByRole("radio", { name: "Negro" }).locator(".."),
    ];
    for (const t of targets) {
      const box = await t.boundingBox();
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("el carrito es un diálogo con foco inicial, Escape y retorno de foco", async ({ page }) => {
    await openWithoutIntro(page, "");
    await waitForHydration(page);
    const trigger = page.getByTestId("header-cart");
    await trigger.focus();
    await page.keyboard.press("Enter");
    const panel = page.getByTestId("cart-panel");
    await expect(panel).toHaveAttribute("open", "");
    await expect(panel.getByRole("button", { name: "Cerrar carrito" })).toBeFocused();
    await expect(page.locator("html")).toHaveAttribute("data-scroll-lock", "");
    await page.keyboard.press("Escape");
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await expect(page.locator("html")).not.toHaveAttribute("data-scroll-lock", "");
  });

  test("fichas con título, metadatos, canónica e imagen para compartir", async ({ page }) => {
    await openWithoutIntro(page, "tienda/hoodie-estructura-01/gris-jaspe/");
    await expect(page).toHaveTitle("Hoodie Estructura 01 · Gris jaspe · ALVENTO");
    await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /Corte amplio/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/tienda\/hoodie-estructura-01\/$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /\/og\/hoodie-gris-frente\.jpg$/);
    // La vista previa no se indexa.
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    // Contenido legible desde el HTML estático (sin JavaScript).
    const html = await (await page.request.get(page.url())).text();
    expect(html).toContain("Hoodie Estructura 01");
    expect(html).toContain("Felpa de 400 g/m²");
  });
});
