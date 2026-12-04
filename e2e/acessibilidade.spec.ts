import { expect, test, type Page } from "@playwright/test";
import { entrar, hojeIso, simular } from "./api";

/** Alvos interativos visíveis com menos de 44 px em algum lado (RNF/UX: alvo ≥ 44). */
async function alvosPequenos(page: Page) {
  const itens = await page.locator('[role="button"], [role="tab"], [role="combobox"], input, textarea, a[href]').all();
  const ruins: string[] = [];
  for (const el of itens) {
    if (!(await el.isVisible())) continue;
    const b = await el.boundingBox();
    if (b && (b.height < 43.5 || b.width < 43.5)) ruins.push(`${(await el.getAttribute("aria-label")) ?? (await el.innerText().catch(() => "?"))} ${Math.round(b.width)}x${Math.round(b.height)}`);
  }
  return ruins;
}

test("a11y: login e chamada têm alvos ≥ 44 px, rótulos e foco por teclado", async ({ page }) => {
  const aula = { id: 7, turmaId: 3, disciplinaId: 2, data: hojeIso(), horario: "23:59:00", conteudo: null, chamadaFeita: false };
  const api = await simular(page, "Professor", {
    "GET /api/v1/aulas/do-dia": (r) => api.json(r, [aula]),
    "GET /api/v1/turmas/3": (r) => api.json(r, { id: 3, nomeExibido: "7º A" }),
    "GET /api/v1/aulas": (r) => api.json(r, api.pag([aula])),
    "GET /api/v1/turmas/3/alunos": (r) => api.json(r, api.pag([{ matriculaId: 11, alunoId: 1, nome: "Ana Souza", situacao: "Ativo", inicio: "2026-02-01" }])),
  });
  await page.goto("/login");
  await expect(page.getByLabel("Usuário")).toBeVisible();
  expect(await alvosPequenos(page), "login").toEqual([]);
  // teclado: Tab chega ao campo de senha e ao botão; Enter envia
  await page.getByLabel("Usuário").focus();
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("Senha")).toBeFocused();
  await entrar(page);
  await page.getByRole("button", { name: "Fazer a chamada" }).click();
  await expect(page.getByRole("button", { name: /Ana Souza: Presente/ })).toBeVisible();
  expect(await alvosPequenos(page), "chamada").toEqual([]);
});
