import { expect, test, type Page } from "@playwright/test";
import { openWithoutIntro, waitForHydration } from "./helpers";

/**
 * La escena del Drop 002: con bajar tantito corre sola hasta el final y con subir tantito se
 * regresa sola (src/components/drops/vuelta).
 */
const ESCENA = "section[aria-labelledby='drop-002-title']";

/** Dónde quedó la escena respecto a la pantalla, en px. */
const lugar = (page: Page) =>
  page.locator(ESCENA).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { arriba: Math.round(r.top), abajo: Math.round(r.bottom - window.innerHeight) };
  });

/** Mueve la página como lo haría un dedo: en pasitos, para que se note hacia dónde va. */
const desliza = (page: Page, px: number) =>
  page.evaluate(async (total) => {
    const pasos = 8;
    for (let i = 0; i < pasos; i++) {
      window.scrollBy({ top: total / pasos, behavior: "instant" });
      await new Promise((r) => requestAnimationFrame(r));
    }
  }, px);

/** En un equipo sin tarjeta gráfica la escena no corre: se ve la foto quieta, y así está bien. */
const corre = (page: Page) => page.locator(ESCENA).evaluate((el) => el.hasAttribute("data-vivo"));

test.describe("Escena del Drop 002", () => {
  test.setTimeout(90_000);

  test("con bajar tantito corre sola hasta el final; con subir tantito, se regresa sola", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    const escena = page.locator(ESCENA);
    await expect(escena).toHaveAttribute("data-vivo", "");
    // Apenas asoma: todavía no arranca.
    await escena.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.6, behavior: "instant" }));
    await expect(escena).toHaveAttribute("data-escena", "inicio");

    await page.waitForTimeout(400);
    test.skip(!(await corre(page)), "Sin tarjeta gráfica");

    // Un empujoncito y ya nadie toca nada: se acomoda, corre y termina.
    await desliza(page, await page.evaluate(() => Math.round(window.innerHeight * 0.32)));
    await expect(escena).toHaveAttribute("data-escena", "corre", { timeout: 15_000 });
    await expect(escena).toHaveAttribute("data-escena", "fin", { timeout: 45_000 });
    await expect(escena.locator("[data-cta]")).toBeVisible();
    // El recorrido que sobraba se saltó: con seguir bajando ya se pasa a lo que sigue.
    await expect.poll(async () => Math.abs((await lugar(page)).abajo)).toBeLessThanOrEqual(3);

    // De regreso, igual: tantito hacia arriba y se rebobina hasta el atardecer.
    await desliza(page, -90);
    await expect(escena).toHaveAttribute("data-escena", "inicio", { timeout: 30_000 });
    await expect.poll(async () => Math.abs((await lugar(page)).arriba)).toBeLessThanOrEqual(3);
  });

  test("no secuestra la página: con prisa se pasa de largo", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    const escena = page.locator(ESCENA);
    await escena.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 40, behavior: "instant" }));
    await desliza(page, 700);
    await page.locator("#piezas-002").evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY + 200, behavior: "instant" }));
    await expect(escena).toHaveAttribute("data-escena", "fin", { timeout: 10_000 });
    // Y ahí se queda: nadie la regresa a la escena.
    await page.waitForTimeout(900);
    expect((await lugar(page)).abajo).toBeLessThan(-150);
  });

  test("un enlace a media acomodada le gana a la escena", async ({ page }) => {
    await openWithoutIntro(page);
    await waitForHydration(page);
    const escena = page.locator(ESCENA);
    // Casi llena la pantalla: empieza a acomodarse sola…
    await escena.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.3, behavior: "instant" }));
    await page.waitForTimeout(260);
    // …y justo ahí la persona se va a otro lado.
    const destino = await page.locator("#registro").evaluate((el) => {
      const y = Math.round(el.getBoundingClientRect().top + window.scrollY);
      window.scrollTo({ top: y, behavior: "instant" });
      return y;
    });
    await page.waitForTimeout(1200);
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - destino)).toBeLessThanOrEqual(3);
  });

  test("al despertar la página ningún bloque cambia de lugar", async ({ page }) => {
    await page.addInitScript(() => {
      const bloques = ["#como-se-pide", "#piezas-002", "#registro", "#dudas", "footer"];
      const lugares: number[][] = [];
      Object.assign(window, { __lugares: lugares });
      const mira = () => {
        if (document.querySelector("footer")) lugares.push(bloques.map((s) => Math.round(document.querySelector(s)!.getBoundingClientRect().top + window.scrollY)));
        requestAnimationFrame(mira);
      };
      requestAnimationFrame(mira);
    });
    await openWithoutIntro(page);
    await waitForHydration(page);
    await page.waitForTimeout(800);
    const [antes, despues] = await page.evaluate(() => {
      const l = (window as unknown as { __lugares: number[][] }).__lugares;
      return [l[0]!, l.at(-1)!];
    });
    antes.forEach((y, i) => expect(Math.abs(y - despues[i]!), `bloque ${i}`).toBeLessThan(60));
  });

  test("con movimiento reducido se ve la foto quieta con las dos frases y el botón", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    await openWithoutIntro(page);
    const escena = page.locator(ESCENA);
    await escena.scrollIntoViewIfNeeded();
    await expect(escena).not.toHaveAttribute("data-vivo", "");
    await expect(escena.locator("picture img")).toBeVisible();
    await expect(escena.getByText("te dimos la espalda.")).toBeVisible();
    await expect(escena.getByRole("link", { name: "Ver las cuatro piezas" })).toBeVisible();
    await context.close();
  });
});
