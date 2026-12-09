import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo CRUD completo requiere un usuario
// confirmado (ver "Como probar" de la Fase 2).

for (const path of ["/ejercicios", "/ejercicios/nuevo", "/ejercicios/11111111-1111-4111-8111-111111111111/editar"]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });
}

// Con sesion real: definir E2E_EMAIL y E2E_PASSWORD (usuario ya confirmado) para activar este flujo.
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("mantenedor de ejercicios (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test("crear, validar, editar, archivar y restaurar", async ({ page }) => {
    const name = `Press e2e ${Date.now()}`;

    await page.goto("/entrar?next=/ejercicios");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/ejercicios$/);
    await expect(page.getByRole("link", { name: "Ejercicios" })).toHaveAttribute("aria-current", "page");

    // Validacion en servidor
    await page.getByRole("link", { name: "Nuevo ejercicio" }).click();
    await page.getByLabel("Nombre").fill(name);
    await page.getByLabel("Series objetivo").fill("0");
    await page.getByLabel("Reps mínimas").fill("12");
    await page.getByLabel("Reps máximas").fill("8");
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page.getByText("Debe ser al menos 1.")).toBeVisible();
    await expect(page.getByText("El máximo no puede ser menor que el mínimo.")).toBeVisible();

    // Crear
    await page.getByLabel("Series objetivo").fill("4");
    await page.getByLabel("Reps máximas").fill("15");
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page).toHaveURL(/\/ejercicios$/);
    await expect(page.getByRole("heading", { name })).toBeVisible();

    // Editar
    await page.getByRole("link", { name: `Editar ${name}` }).click();
    await page.getByLabel("Series objetivo").fill("5");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByText("5 series × 12-15 reps")).toBeVisible();

    // Archivar y ver en el filtro
    await page.getByRole("button", { name: `Archivar ${name}` }).click();
    await expect(page.getByRole("heading", { name })).toBeHidden();
    await page.getByRole("link", { name: "Archivados" }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();

    // Restaurar
    await page.getByRole("button", { name: `Restaurar ${name}` }).click();
    await expect(page.getByRole("heading", { name })).toBeHidden();
  });
});
