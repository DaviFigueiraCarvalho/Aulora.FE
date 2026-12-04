import { expect, test } from "@playwright/test";
import { entrar, simular, vazio } from "./api";

test("login: senha errada mostra erro e não entra", async ({ page }) => {
  await simular(page, "Professor", {}, { senhaCerta: "segredo" });
  await entrar(page, "errada");
  await expect(page.getByText("Não foi possível entrar")).toBeVisible();
  await expect(page).toHaveURL(/login/);
});

test("login: professor entra e vê a tela Hoje", async ({ page }) => {
  await simular(page, "Professor", { "GET /api/v1/aulas/do-dia": vazio });
  await entrar(page);
  await expect(page.getByText("Hoje", { exact: true }).first()).toBeVisible();
  await expect(page).toHaveURL(/professor/);
});

test("permissão negada: professor não acessa a área da direção", async ({ page }) => {
  await simular(page, "Professor", { "GET /api/v1/aulas/do-dia": vazio });
  await entrar(page);
  await expect(page).toHaveURL(/professor/);
  await page.goto("/direcao/usuarios");
  await expect(page).not.toHaveURL(/direcao/);
});
