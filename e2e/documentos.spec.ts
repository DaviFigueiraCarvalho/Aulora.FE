import { expect, test } from "@playwright/test";
import { entrar, simular } from "./api";

test("documento: secretaria emite declaração de matrícula", async ({ page }) => {
  let corpo: { tipo?: string; alunoId?: number } | null = null;
  const api = await simular(page, "Secretaria", {
    "GET /api/v1/anos-letivos": (r) => api.json(r, api.pag([{ id: 1, ano: new Date().getFullYear() }])),
    "GET /api/v1/alunos": (r) => api.json(r, api.pag([{ id: 1, nome: "Ana Souza" }])),
    "GET /api/v1/documentos": (r) => api.json(r, api.pag([])),
    "GET /api/v1/painel": (r) => api.json(r, {}),
    "POST /api/v1/documentos": (r) => {
      corpo = r.request().postDataJSON();
      return api.json(r, {
        documento: { id: 1, tipo: corpo!.tipo, titulo: "Declaração de matrícula", alunoId: 1, emitidoEmUtc: new Date().toISOString() },
        conteudo: { titulo: "Declaração de matrícula", escolaNome: "Escola Teste", emitidoEmUtc: new Date().toISOString(), blocos: [{ titulo: "Aluno", texto: "Ana Souza está matriculada." }] },
      });
    },
  });
  await entrar(page);
  await page.goto("/secretaria/documentos?tipo=DeclaracaoMatricula");
  await page.getByRole("combobox", { name: /Aluno/ }).click();
  await page.getByRole("menuitem", { name: "Ana Souza" }).click();
  await page.getByRole("button", { name: /^Emitir/ }).click();
  await expect(page.getByText("Ana Souza está matriculada.")).toBeVisible();
  expect(corpo!.tipo).toBe("DeclaracaoMatricula");
  expect(corpo!.alunoId).toBe(1);
});
