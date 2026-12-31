import { defineConfig, devices } from "@playwright/test";

/**
 * Recorridos reales contra la exportación estática de vista previa servida con la
 * ruta base de GitHub Pages (/ALVENTO). Usa el Edge instalado (sin descargas).
 *
 *   npm run test:e2e        (construye la vista previa y corre todo)
 *
 * Safari de iPhone (WebKit) es opcional porque se descarga una vez:
 *   npx playwright install webkit
 *   E2E_WEBKIT=1 npm run test:e2e
 */
const PORT = Number(process.env.E2E_PORT ?? 4173);
export const BASE = `http://localhost:${PORT}/ALVENTO`;
/** Con la tarjeta gráfica, como la gente: sin ella la escena del 002 se queda en su foto quieta. */
const conTarjeta = { launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist"] } };

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 45_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: 4,
  retries: 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: `${BASE}/`,
    locale: "es-MX",
    timezoneId: "America/Mexico_City",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Edge"], viewport: { width: 1440, height: 900 }, channel: "msedge", ...conTarjeta } },
    {
      name: "movil",
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 3, channel: "msedge", ...conTarjeta },
    },
    ...(process.env.E2E_WEBKIT ? [{ name: "iphone", use: { ...devices["iPhone 14"] } }] : []),
  ],
  webServer: {
    command: "node scripts/serve-out.mjs",
    url: `${BASE}/`,
    reuseExistingServer: true,
    env: { PORT: String(PORT), BASE_PATH: "/ALVENTO" },
    timeout: 30_000,
  },
});
