import { expect, test } from "@playwright/test";

test("ruta privada sin sesión redirige a /entrar con next", async ({ page }) => {
  await page.goto("/hoy");
  await expect(page).toHaveURL(/\/entrar\?next=%2Fhoy/);
  await expect(page.getByRole("heading", { name: "Entrar" })).toBeVisible();
});

test("crear cuenta valida en servidor con mensajes en español", async ({ page }) => {
  await page.goto("/crear-cuenta");
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Email").fill("no-es-email");
  await page.getByLabel("Contraseña", { exact: true }).fill("12345678");
  await page.getByLabel("Repite la contraseña").fill("distinta123");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Ingresa un correo válido.")).toBeVisible();
  await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
});

test("/entrar enlaza a crear cuenta y a recuperar", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByRole("link", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/\/crear-cuenta/);
  await page.goto("/entrar");
  await page.getByRole("link", { name: /Olvidaste/ }).click();
  await expect(page).toHaveURL(/\/recuperar/);
});

test("/auth/confirm con enlace inválido vuelve a /entrar con aviso", async ({ page }) => {
  await page.goto("/auth/confirm?token_hash=invalido&type=recovery");
  await expect(page).toHaveURL(/\/entrar\?error=enlace/);
  await expect(page.getByText(/enlace expiró/)).toBeVisible();
});
