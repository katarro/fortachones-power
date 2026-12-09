import { defineConfig, devices } from "@playwright/test";

// E2E sin credenciales: solo flujos que no tocan Supabase con datos reales.
// Requiere .env.local con las variables publicas (ver .env.example).
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://localhost:3000", ...devices["Pixel 7"] },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000/entrar",
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
