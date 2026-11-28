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
      for (const e of list.getEntries()) window.__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as Array<PerformanceEntry & { value: number; hadRecentInput: boolean }>) {
        if (!e.hadRecentInput) window.__cls += e.value;
      }
    }).observe({ type: "layout-shift", buffered: true });
    const tick = (t: number) => {
      window.__frames.push(t);
      if (t < 3_500) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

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
    await expect(page.locator("html")).toHaveAttribute("data-intro", "done", { timeout: 9_000 });
    await page.waitForTimeout(1_200);
    const { lcp, cls, frames } = await page.evaluate(() => ({ lcp: window.__lcp, cls: window.__cls, frames: window.__frames }));
    // Fluidez durante la ráfaga (0.35–1.6 s desde el primer cuadro animado).
    const start = frames[0] ?? 0;
    const window1 = frames.filter((t) => t - start > 350 && t - start < 1_600);
    const fps = window1.length / 1.25;
    info.annotations.push({ type: "LCP (ms)", description: lcp.toFixed(0) }, { type: "CLS", description: cls.toFixed(4) }, { type: "FPS intro (CPU 4×)", description: fps.toFixed(1) });
    console.log(`[${info.project.name}] intro · LCP ${lcp.toFixed(0)} ms · CLS ${cls.toFixed(4)} · ${fps.toFixed(1)} fps (CPU 4×, 4G lenta)`);
    expect(cls).toBeLessThan(0.1);
    expect(lcp).toBeLessThan(4_000);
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
    expect(cls).toBeLessThan(0.1);
    expect(lcp).toBeLessThan(4_000);
  });
});
