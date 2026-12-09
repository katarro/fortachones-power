import { expect, test } from "@playwright/test";

// Sin credenciales: solo lo verificable sin sesion. El flujo completo requiere un usuario confirmado
// (E2E_EMAIL / E2E_PASSWORD); el propio test crea el ejercicio que necesita.

for (const path of ["/hoy", "/hoy/sesion/11111111-1111-4111-8111-111111111111"]) {
  test(`${path} sin sesión redirige a /entrar con next`, async ({ page }) => {
    await page.goto(path);
    await expect(page).toHaveURL(/\/entrar\?next=/);
    await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
  });
}

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("registro de entrenamiento (con sesión)", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar el flujo completo.");

  test("sesión libre: series, editar y borrar con confirmación", async ({ page }) => {
    const exercise = `Sentadilla e2e ${Date.now()}`;

    await page.goto("/entrar?next=/ejercicios");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/ejercicios$/);

    // Ejercicio propio para la prueba
    await page.getByRole("link", { name: "Nuevo ejercicio" }).click();
    await page.getByLabel("Nombre").fill(exercise);
    await page.getByRole("button", { name: "Crear ejercicio" }).click();
    await expect(page.getByRole("heading", { name: exercise })).toBeVisible();

    // Hoy: iniciar o retomar sesión libre
    await page.goto("/hoy");
    const start = page.getByRole("button", { name: "Sesión libre" });
    if (await start.isVisible()) await start.click();
    else await page.getByRole("link", { name: "Continuar sesión libre" }).click();
    await expect(page).toHaveURL(/\/hoy\/sesion\/[0-9a-f-]+$/);

    // Agregar el ejercicio a la sesión
    await page.getByLabel("Agregar ejercicio").selectOption({ label: exercise });
    await page.getByRole("button", { name: "Agregar a la sesión" }).click();
    const block = page.getByRole("region", { name: exercise });
    await expect(block).toBeVisible();

    // Modo enfoque: solo este ejercicio; el borrador sobrevive al alternar
    await block.getByLabel("Repeticiones").fill("8");
    const focus = block.getByRole("button", { name: new RegExp(`^Enfocar ${exercise}`) });
    await expect(focus).toHaveAttribute("aria-pressed", "false");
    await focus.click();
    const unfocus = block.getByRole("button", { name: new RegExp(`^Ver todo.*${exercise}`) });
    await expect(unfocus).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("heading", { name: "Sesión", exact: true })).toBeHidden();
    await expect(page.getByLabel("Agregar ejercicio")).toBeHidden();
    await expect(block).toBeInViewport();
    await unfocus.click();
    await expect(page.getByLabel("Agregar ejercicio")).toBeVisible();
    await expect(block.getByLabel("Repeticiones")).toHaveValue("8");

    // Teclado numérico
    await expect(block.getByLabel("Repeticiones")).toHaveAttribute("inputmode", "numeric");
    await expect(block.getByLabel(/^Peso/)).toHaveAttribute("inputmode", "decimal");

    // 3 series de 11 reps con 60 kg: el formulario conserva los valores de la serie anterior
    await block.getByLabel("Repeticiones").fill("11");
    await block.getByLabel(/^Peso/).fill("60");
    await block.getByRole("button", { name: "Guardar serie" }).click();
    await expect(block.getByText("11 reps × 60 kg")).toHaveCount(1);

    await expect(block.getByRole("button", { name: /Repetir anterior/ })).toHaveCount(0);
    await block.getByRole("button", { name: "Guardar serie" }).click();
    await expect(block.getByText("11 reps × 60 kg")).toHaveCount(2);
    await block.getByRole("button", { name: "Guardar serie" }).click();
    await expect(block.getByText("11 reps × 60 kg")).toHaveCount(3);

    // Botones +/- (paso por defecto 2,5): 60 -> 62,5
    await block.getByRole("button", { name: /^Sumar .* a Peso/ }).click();
    await expect(block.getByLabel(/^Peso/)).toHaveValue("62,5");

    // La serie guardada ya no ofrece agregar dropsets
    await expect(page.getByRole("button", { name: /dropset/i })).toHaveCount(0);

    // Editar la serie 2
    await block.getByRole("button", { name: `Editar serie 2 de ${exercise}` }).click();
    await block.getByLabel("Repeticiones").last().fill("9");
    await block.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(block.getByText("9 reps × 60 kg")).toBeVisible();

    // Borrar la serie 3 pide confirmación: Cancelar la conserva, Confirmar la borra
    await block.getByRole("button", { name: `Borrar serie 3 de ${exercise}` }).click();
    await expect(block.getByText(`¿Borrar la serie 3 de ${exercise}?`)).toBeVisible();
    await block.getByRole("button", { name: "Cancelar" }).click();
    await expect(block.getByText("Serie 3", { exact: true })).toBeVisible();
    await block.getByRole("button", { name: `Borrar serie 3 de ${exercise}` }).click();
    await block.getByRole("button", { name: `Confirmar borrado de la serie 3 de ${exercise}` }).click();
    await expect(block.getByText("Serie 3", { exact: true })).toHaveCount(1); // solo el formulario de la próxima serie
    await expect(block.getByText("11 reps × 60 kg")).toHaveCount(1);

    // Terminar y borrar la sesión
    await page.getByRole("button", { name: "Terminar sesión" }).click();
    await expect(page.getByText("Terminada").first()).toBeVisible();
    await page.getByRole("button", { name: "Borrar sesión" }).click();
    await page.getByRole("button", { name: "Confirmar borrar sesión" }).click();
    await expect(page).toHaveURL(/\/hoy$/);
  });

  test("el paso del peso se puede configurar", async ({ page }) => {
    await page.goto("/entrar?next=/hoy");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/hoy$/);

    await page.getByLabel("Paso del peso (kg)").fill("0");
    await page.getByRole("button", { name: "Guardar paso" }).click();
    await expect(page.getByText("El paso debe ser mayor que 0.")).toBeVisible();

    await page.getByLabel("Paso del peso (kg)").fill("2,5");
    await page.getByRole("button", { name: "Guardar paso" }).click();
    await expect(page.getByText("Paso guardado.")).toBeVisible();
  });
});
