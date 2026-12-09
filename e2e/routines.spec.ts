import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo completo requiere un usuario confirmado
// (E2E_EMAIL / E2E_PASSWORD) con al menos 2 ejercicios activos o los crea el propio test.

for (const path of ["/rutinas", "/rutinas/nueva", "/rutinas/11111111-1111-4111-8111-111111111111/editar"]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });
}

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("rutinas (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test("crear ejercicios, armar rutina, asignar días, reordenar, archivar y eliminar", async ({ page }) => {
    const stamp = Date.now();
    const ex1 = `Press rutina ${stamp}`;
    const ex2 = `Remo rutina ${stamp}`;
    const routine = `Torso ${stamp}`;

    await page.goto("/entrar?next=/ejercicios");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/ejercicios$/);

    // Dos ejercicios activos para la rutina
    for (const name of [ex1, ex2]) {
      await page.getByRole("link", { name: "Nuevo ejercicio" }).click();
      await page.getByLabel("Nombre").fill(name);
      await page.getByRole("button", { name: "Crear ejercicio" }).click();
      await expect(page.getByRole("heading", { name })).toBeVisible();
    }

    // Acceso a rutinas desde Ejercicios
    await page.getByRole("link", { name: "Mis rutinas" }).click();
    await expect(page).toHaveURL(/\/rutinas$/);

    // Validación en servidor
    await page.getByRole("link", { name: "Nueva rutina" }).click();
    await page.getByRole("button", { name: "Crear rutina" }).click();
    await expect(page.getByText("Ingresa el nombre de la rutina.")).toBeVisible();

    // Crear con días (Lunes y Miércoles) -> pasa a la edición
    await page.getByLabel("Nombre").fill(routine);
    await page.getByLabel("Lunes").check({ force: true });
    await page.getByLabel("Miércoles").check({ force: true });
    await page.getByRole("button", { name: "Crear rutina" }).click();
    await expect(page).toHaveURL(/\/rutinas\/[0-9a-f-]+\/editar$/);

    // Agregar ejercicios (solo activos) y evitar duplicados: el agregado desaparece del selector
    await page.getByLabel("Agregar ejercicio").selectOption({ label: ex1 });
    await page.getByRole("button", { name: "Agregar a la rutina" }).click();
    await expect(page.getByRole("heading", { name: new RegExp(ex1) })).toBeVisible();
    await page.getByLabel("Agregar ejercicio").selectOption({ label: ex2 });
    await page.getByRole("button", { name: "Agregar a la rutina" }).click();
    await expect(page.getByRole("heading", { name: new RegExp(ex2) })).toBeVisible();
    await expect(page.getByLabel("Agregar ejercicio").locator(`option:text("${ex1}")`)).toHaveCount(0);

    // Reordenar: el segundo sube al primer lugar
    await page.getByRole("button", { name: `Subir ${ex2}` }).click();
    await expect(page.getByRole("heading", { level: 3 }).first()).toContainText(ex2);

    // Quitar
    await page.getByRole("button", { name: `Quitar ${ex1} de la rutina` }).click();
    await expect(page.getByRole("heading", { name: new RegExp(ex1) })).toBeHidden();

    // En la lista: nombre, días y 1 ejercicio
    await page.getByRole("link", { name: "Volver a rutinas" }).click();
    await expect(page.getByRole("heading", { name: routine })).toBeVisible();
    await expect(page.getByText("Lun, Mié").first()).toBeVisible();

    // Archivar -> Archivadas -> Eliminar
    await page.getByRole("button", { name: `Archivar ${routine}` }).click();
    await expect(page.getByRole("heading", { name: routine })).toBeHidden();
    await page.getByRole("link", { name: "Archivadas" }).click();
    await expect(page.getByRole("heading", { name: routine })).toBeVisible();
    await page.getByRole("button", { name: `Eliminar ${routine} definitivamente` }).click();
    await expect(page.getByRole("heading", { name: routine })).toBeHidden();
  });
});
