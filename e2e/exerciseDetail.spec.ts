import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo completo requiere un usuario confirmado
// (E2E_EMAIL / E2E_PASSWORD) y crea el ejercicio que necesita.

for (const path of [
  "/ejercicios/3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a7b",
  "/ejercicios/basura",
  "/ejercicios/3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6a7b/editar",
]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
  });
}

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("detalle de ejercicio (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test.beforeEach(async ({ page }) => {
    await page.goto("/entrar?next=/ejercicios");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/ejercicios/);
  });

  test("uuid inexistente o mal formado => 404 (muestra la página de no encontrado)", async ({ page }) => {
    for (const id of ["3f2b8c1e-5a4d-4e6f-9a1b-2c3d4e5f6aff", "basura"]) {
      await page.goto(`/ejercicios/${id}`);
      await expect(page.getByText(/404|could not be found|no se encontr/i).first()).toBeVisible();
      await expect(page.getByRole("heading", { name: "Aún sin registros" })).toBeHidden();
    }
  });

  test("ejercicio nuevo: se llega desde la lista, estado vacío y sin scroll horizontal a 360px", async ({ page }) => {
    const name = `Remo e2e ${Date.now()}`;
    await page.goto("/ejercicios/nuevo");
    await page.getByLabel("Nombre").fill(name);
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();

    await page.setViewportSize({ width: 360, height: 800 });
    await page.getByRole("link", { name: `Ver detalle de ${name}` }).click();
    await expect(page).toHaveURL(/\/ejercicios\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name, level: 1 })).toBeVisible();
    await expect(page.getByText("Aún sin registros")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflow).toBe(false);

    // La edición sigue funcionando.
    await page.getByRole("link", { name: `Editar ${name}` }).click();
    await expect(page).toHaveURL(/\/editar$/);
  });
});
