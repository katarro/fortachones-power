import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo completo requiere un usuario confirmado
// (E2E_EMAIL / E2E_PASSWORD) y crea el ejercicio que necesita.

for (const path of ["/progreso", "/progreso?ejercicio=3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a7b&semanas=8"]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
  });
}

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("progreso (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test.beforeEach(async ({ page }) => {
    await page.goto("/entrar?next=/progreso");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/progreso/);
  });

  test("ejercicio inexistente o con formato inválido => 404", async ({ page }) => {
    for (const id of ["3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6aff", "basura"]) {
      const res = await page.goto(`/progreso?ejercicio=${id}`);
      expect(res?.status()).toBe(404);
    }
  });

  test("ejercicio nuevo sin series: estado vacío, filtros y sin scroll horizontal a 360px", async ({ page }) => {
    const name = `Press e2e ${Date.now()}`;
    await page.goto("/ejercicios/nuevo");
    await page.getByLabel("Nombre").fill(name);
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();

    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto("/progreso");
    await expect(page.getByRole("heading", { name: "Progreso", level: 1 })).toBeVisible();
    await page.getByLabel("Ejercicio").selectOption({ label: name });
    await page.getByLabel("Rango").selectOption("8");
    await page.getByRole("button", { name: "Ver progreso" }).click();
    await expect(page).toHaveURL(/semanas=8/);
    await expect(page.getByText("Sin registros", { exact: true })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);
  });

  test("la pestaña Progreso de la barra inferior lleva a /progreso", async ({ page }) => {
    await page.goto("/hoy");
    await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Progreso" }).click();
    await expect(page).toHaveURL(/\/progreso/);
  });
});
