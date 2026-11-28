import { expect, type Page } from "@playwright/test";

/** Abre una ruta marcando la intro como vista (para pruebas que no son de la intro). */
export async function openWithoutIntro(page: Page, path = "") {
  await page.addInitScript(() => {
    try {
      sessionStorage.setItem("alvento:intro", "1");
    } catch {
      /* noop */
    }
  });
  await page.goto(path);
  await expect(page.locator("html")).not.toHaveAttribute("data-intro", /play|reduced/);
}

/** Espera a que React hidrate (el carrito se resuelve en el cliente). */
export async function waitForHydration(page: Page) {
  await expect(page.getByTestId("header-cart")).toBeVisible();
  await page.waitForFunction(() => document.querySelector("[data-testid=cart-section] p")?.textContent?.includes("Cargando") !== true);
}

export async function cartCount(page: Page): Promise<number> {
  const label = (await page.getByTestId("header-cart").getAttribute("aria-label")) ?? "";
  return Number(label.match(/(\d+)/)?.[1] ?? NaN);
}

export async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow, "desborde horizontal en px").toBeLessThanOrEqual(0);
}
