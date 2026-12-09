import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo completo requiere un usuario confirmado
// (E2E_EMAIL / E2E_PASSWORD); el propio test crea el ejercicio y la rutina que necesita.

for (const path of ["/semana", "/semana?semana=2026-12-07"]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });
}

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("semana actual (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test.beforeEach(async ({ page }) => {
    await page.goto("/entrar?next=/semana");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/semana$/);
  });

  test("muestra 7 días, destaca hoy y navega entre semanas", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Semana", level: 1 })).toBeVisible();
    await expect(page.getByRole("list", { name: "Días de la semana" }).getByRole("listitem")).toHaveCount(7);
    await expect(page.locator('[aria-current="date"]')).toHaveCount(1);
    await expect(page.getByRole("link", { name: "Esta semana" })).toBeHidden();

    await page.getByRole("link", { name: /Anterior/ }).click();
    await expect(page).toHaveURL(/\/semana\?semana=\d{4}-\d{2}-\d{2}$/);
    await expect(page.locator('[aria-current="date"]')).toHaveCount(0);
    await page.getByRole("link", { name: "Esta semana" }).click();
    await expect(page).toHaveURL(/\/semana$/);
    await expect(page.locator('[aria-current="date"]')).toHaveCount(1);
  });

  test("un parámetro inválido muestra la semana actual", async ({ page }) => {
    await page.goto("/semana?semana=basura");
    await expect(page.locator('[aria-current="date"]')).toHaveCount(1);
  });

  test("hoy refleja el entrenamiento libre registrado", async ({ page }) => {
    const exercise = `Remo e2e ${Date.now()}`;
    await page.goto("/ejercicios/nuevo");
    await page.getByLabel("Nombre").fill(exercise);
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page.getByRole("heading", { name: exercise })).toBeVisible();

    await page.goto("/hoy");
    const start = page.getByRole("button", { name: "Sesión libre" });
    if (await start.isVisible()) await start.click();
    else await page.getByRole("link", { name: "Continuar sesión libre" }).click();
    await expect(page).toHaveURL(/\/hoy\/sesion\/[0-9a-f-]+$/);
    await page.getByLabel("Agregar ejercicio").selectOption({ label: exercise });
    await page.getByRole("button", { name: "Agregar a la sesión" }).click();
    const block = page.getByRole("region", { name: exercise });
    await block.getByLabel("Repeticiones").fill("10");
    await block.getByLabel(/^Peso/).fill("40");
    await block.getByRole("button", { name: "Guardar serie" }).click();
    await expect(block.getByText("10 × 40 kg", { exact: true })).toHaveCount(1);

    await page.getByRole("link", { name: "Semana" }).click();
    const today = page.locator('[aria-current="date"]');
    await expect(today.getByText("Hoy", { exact: true })).toBeVisible();
    await expect(today.getByText(exercise)).toBeVisible();
    await expect(today.getByText(/1 serie · 400 kg/)).toBeVisible();

    // Limpieza: borrar la sesión desde su enlace
    await today.getByRole("link", { name: /Sesión libre|serie/ }).first().click();
    await page.getByRole("button", { name: "Borrar sesión" }).click();
    await page.getByRole("button", { name: "Confirmar borrar sesión" }).click();
    await expect(page).toHaveURL(/\/hoy$/);
  });

  test("sin scroll horizontal a 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/semana");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });
});
