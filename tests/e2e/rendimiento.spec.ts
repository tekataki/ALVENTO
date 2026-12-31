import { expect, test, type Page } from "@playwright/test";

declare global {
  interface Window {
    __lcp: number;
    __cls: number;
    __frames: number[];
  }
}

async function observeVitals(page: Page) {
  await page.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    window.__frames = [];
    new PerformanceObserver((list) => {
      // El video se enciende encima de su propia foto: no es contenido nuevo. La foto se mide aparte.
      for (const e of list.getEntries() as Array<PerformanceEntry & { element?: Element | null }>) {
        if (e.element?.tagName !== "VIDEO") window.__lcp = e.startTime;
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
        if (!e.hadRecentInput) window.__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    const tick = (t: number) => {
      window.__frames.push(t);
      if (t < 5_000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Cuándo terminó de bajar la foto del hero. El navegador no siempre la cuenta como LCP si llega
 * mientras corre la intro, así que se revisa directo. Si no está, da infinito y la prueba falla.
 */
const fotoDelHero = (page: Page) =>
  page.evaluate(() => {
    const img = document.querySelector<HTMLImageElement>("[data-hero-photo] img");
    if (!img?.complete || !img.naturalWidth) return Infinity;
    return performance.getEntriesByName(img.currentSrc).at(-1)?.toJSON().responseEnd ?? Infinity;
  }) as Promise<number>;

/** Equipo modesto: CPU 4× más lenta y red 4G lenta. */
async function throttle(page: Page, cpu = 4) {
  const client = await page.context().newCDPSession(page);
  await client.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  await client.send("Network.enable");
  await client.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  });
}

test.describe("Rendimiento de laboratorio", () => {
  test.skip(({ browserName }) => browserName !== "chromium", "CDP solo en Chromium/Edge");

  test("portada con intro: LCP, CLS y fluidez en equipo modesto", async ({ page }, info) => {
    await observeVitals(page);
    await throttle(page, 4);
    await page.goto("");
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done", { timeout: 14_000 });
    await page.waitForTimeout(1_200);
    const { lcp, cls, frames } = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls, frames: window.__frames }));
    // Fluidez durante la ráfaga (0.7–2.0 s desde el primer cuadro animado).
    const start = frames[0] ?? 0;
    const window1 = frames.filter((t) => t - start > 700 && t - start < 2_000);
    const fps = window1.length / 1.3;
    info.annotations.push({ type: "LCP (ms)", description: lcp.toFixed(0) }, { type: "CLS", description: cls.toFixed(4) }, { type: "FPS intro (CPU 4×)", description: fps.toFixed(1) });
    console.log(`[${info.project.name}] intro · LCP ${lcp.toFixed(0)} ms · CLS ${cls.toFixed(4)} · ${fps.toFixed(1)} fps (CPU 4×, 4G lenta)`);
    const foto = await fotoDelHero(page);
    console.log(`[${info.project.name}] foto del hero lista a los ${foto.toFixed(0)} ms`);
    expect(cls).toBeLessThan(0.1);
    expect(lcp).toBeLessThan(4_000);
    expect(foto).toBeLessThan(4_000);
  });

  test("visita repetida sin intro: LCP y CLS", async ({ page }, info) => {
    await page.addInitScript(() => sessionStorage.setItem("alvento:intro", "1"));
    await observeVitals(page);
    await throttle(page, 4);
    await page.goto("");
    await page.waitForTimeout(3_500);
    const { lcp, cls } = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls }));
    info.annotations.push({ type: "LCP (ms)", description: lcp.toFixed(0) }, { type: "CLS", description: cls.toFixed(4) });
    console.log(`[${info.project.name}] sin intro · LCP ${lcp.toFixed(0)} ms · CLS ${cls.toFixed(4)} (CPU 4×, 4G lenta)`);
    const foto = await fotoDelHero(page);
    console.log(`[${info.project.name}] foto del hero lista a los ${foto.toFixed(0)} ms`);
    expect(cls).toBeLessThan(0.1);
    expect(lcp).toBeLessThan(4_000);
    expect(foto).toBeLessThan(4_000);
  });
});
