import { expect, test } from "@playwright/test";

// Sin credenciales: PWA, service worker y proteccion del dispatcher (nada de esto exige sesion).

test("el service worker se sirve como JavaScript, sin caché y sin redirigir a /entrar", async ({ request }) => {
  const res = await request.get("/sw.js", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toContain("javascript");
  expect(res.headers()["cache-control"]).toContain("no-cache");
  const body = await res.text();
  expect(body).toContain('addEventListener("push"');
  expect(body).toContain('addEventListener("notificationclick"');
  expect(body).toContain("requireInteraction");
});

test("el manifest se sirve válido y los iconos existen", async ({ request }) => {
  const res = await request.get("/manifest.webmanifest", { maxRedirects: 0 });
  expect(res.status()).toBe(200);
  const manifest = await res.json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/hoy", lang: "es" });
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
  for (const icon of manifest.icons) {
    const r = await request.get(icon.src, { maxRedirects: 0 });
    expect(r.status(), icon.src).toBe(200);
    expect(r.headers()["content-type"]).toContain("image/png");
  }
});

test("el dispatcher rechaza llamadas sin el secreto (nunca redirige a /entrar)", async ({ request }) => {
  const anon = await request.post("/api/push/dispatch", { maxRedirects: 0 });
  // 401 con CRON_SECRET configurado; 503 si el entorno aun no tiene las variables.
  expect([401, 503]).toContain(anon.status());
  const wrong = await request.post("/api/push/dispatch", { maxRedirects: 0, headers: { Authorization: "Bearer incorrecto" } });
  expect([401, 503]).toContain(wrong.status());
  const get = await request.get("/api/push/dispatch", { maxRedirects: 0 });
  expect(get.status()).toBe(405);
});

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("cronómetro de descanso (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test("configurar descanso en /hoy e iniciar, pausar y terminar en la sesión", async ({ page }) => {
    await page.clock.install();
    await page.goto("/entrar?next=/hoy");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/hoy$/);

    // Ajustes: 0 min 10 s
    const minutes = page.getByRole("textbox", { name: /^Minutos/ });
    const seconds = page.getByRole("textbox", { name: /^Segundos/ });
    await minutes.fill("0");
    await seconds.fill("10");
    await page.getByRole("button", { name: "Guardar descanso" }).click();
    await expect(page.getByText("Descanso guardado: 10 s.")).toBeVisible();
    await page.reload();
    await expect(page.getByRole("textbox", { name: /^Segundos/ })).toHaveValue("10");

    // Valida en el rango
    await page.getByRole("textbox", { name: /^Segundos/ }).fill("2");
    await expect(page.getByText("El descanso debe estar entre 5 s y 60 min.").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Guardar descanso" })).toBeDisabled();

    // Sesión libre
    const start = page.getByRole("button", { name: "Sesión libre" });
    if (await start.isVisible()) await start.click();
    else await page.getByRole("link", { name: "Continuar sesión libre" }).click();
    await expect(page).toHaveURL(/\/hoy\/sesion\/[0-9a-f-]+$/);

    await expect(page.getByRole("timer")).toHaveText("0:10");
    await page.getByRole("button", { name: /Iniciar descanso/ }).click();
    await expect(page.getByRole("status").filter({ hasText: "Descanso en curso" })).toBeVisible();

    await page.clock.fastForward(4000);
    await expect(page.getByRole("timer")).toHaveText("0:06");
    await page.getByRole("button", { name: "Pausar" }).click();
    await page.clock.fastForward(20_000);
    await expect(page.getByRole("timer")).toHaveText("0:06");
    await page.getByRole("button", { name: "Reanudar" }).click();

    // Persiste al recargar
    await page.reload();
    await expect(page.getByRole("status").filter({ hasText: "Descanso en curso" })).toBeVisible();

    await page.clock.fastForward(10_000);
    await expect(page.getByRole("status").filter({ hasText: "¡Descanso terminado!" })).toBeVisible();
    await page.getByRole("button", { name: "Detener alarma" }).click();
    await expect(page.getByRole("timer")).toHaveText("0:10");
  });
});
