import { expect, test } from "@playwright/test";
import { openWithoutIntro } from "./helpers";

test.describe("Contador de drops", () => {
  test("sin fecha: Fecha por anunciar", async ({ page }) => {
    await openWithoutIntro(page, "drops/");
    await expect(page.getByRole("heading", { name: "Drop 002" })).toBeVisible();
    await expect(page.getByTestId("countdown").getByText("Fecha por anunciar")).toBeVisible();
  });

  test("programado: cuenta días, horas, minutos y segundos en hora de México", async ({ page }) => {
    await openWithoutIntro(page, "drops/?drop=scheduled");
    const countdown = page.getByTestId("countdown");
    await expect(countdown).toHaveAttribute("data-phase", "scheduled");
    await expect(countdown.getByText("días")).toBeVisible();
    await expect(countdown.getByText(/hora del centro de México/)).toBeVisible();
    const first = await countdown.locator("[aria-hidden=true]").innerText();
    await page.waitForTimeout(1_300);
    const second = await countdown.locator("[aria-hidden=true]").innerText();
    expect(second).not.toBe(first);
    // Los dígitos no se anuncian cada segundo.
    await expect(countdown.locator("[aria-hidden=true]").first()).toBeAttached();
  });

  test("al llegar a cero sin publicar: Lanzamiento por confirmar (el reloj no abre ventas)", async ({ page }) => {
    await openWithoutIntro(page, "drops/?drop=zero");
    const countdown = page.getByTestId("countdown");
    await expect(countdown).toHaveAttribute("data-phase", "scheduled");
    await expect(countdown.getByText("Lanzamiento por confirmar", { exact: true })).toBeVisible({ timeout: 12_000 });
    await expect(countdown.getByRole("link", { name: /Ver drop/ })).toHaveCount(0);
  });

  test("al llegar a cero y publicado: Ver drop", async ({ page }) => {
    await openWithoutIntro(page, "drops/?drop=live-at-zero");
    const countdown = page.getByTestId("countdown");
    await expect(countdown.getByRole("link", { name: /Ver drop/ })).toBeVisible({ timeout: 12_000 });
  });

  test("drop activo", async ({ page }) => {
    await openWithoutIntro(page, "drops/?drop=live");
    await expect(page.getByTestId("countdown").getByText("Disponible ahora")).toBeVisible();
  });
});
