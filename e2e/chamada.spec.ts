import { expect, test } from "@playwright/test";
import { entrar, hojeIso, simular } from "./api";

test("chamada: todos presentes, marca uma falta e confirma", async ({ page }) => {
  let enviado: { id: string; registros: { matriculaId: number; situacao: string }[] } | null = null;
  const api = await simular(page, "Professor", {
    "GET /api/v1/aulas/do-dia": (r) => api.json(r, [{ id: 7, turmaId: 3, disciplinaId: 2, data: hojeIso(), horario: "23:59:00", conteudo: null, chamadaFeita: false }]),
    "GET /api/v1/turmas/3": (r) => api.json(r, { id: 3, nomeExibido: "7º A" }),
    "GET /api/v1/aulas": (r) => api.json(r, api.pag([{ id: 7, turmaId: 3, disciplinaId: 2, data: hojeIso(), horario: "23:59:00", conteudo: null, chamadaFeita: false }])),
    "GET /api/v1/turmas/3/alunos": (r) => api.json(r, api.pag([
      { matriculaId: 11, alunoId: 1, nome: "Ana Souza", situacao: "Ativo", inicio: "2026-02-01" },
      { matriculaId: 12, alunoId: 2, nome: "Bruno Lima", situacao: "Ativo", inicio: "2026-02-01" },
    ])),
    "POST /api/v1/sync/lotes": (r) => {
      enviado = r.request().postDataJSON().itens[0];
      return api.json(r, { itens: [{ id: enviado!.id, resultado: "Aceito" }], servidorEmUtc: new Date().toISOString() });
    },
  });
  await entrar(page);
  await page.getByRole("button", { name: "Fazer a chamada" }).click();
  await page.waitForURL("**/professor/aula/7*");
  await expect(page.getByText("2 presentes · 0 faltas")).toBeVisible();
  await page.getByRole("button", { name: /Bruno Lima: .*marcar falta/ }).click();
  await expect(page.getByText("1 presentes · 1 falta")).toBeVisible();
  await page.getByRole("button", { name: "Confirmar chamada" }).click();
  await expect(page.getByText("Chamada confirmada.")).toBeVisible();
  expect(enviado!.registros.find((x) => x.matriculaId === 12)?.situacao).toBe("Falta");
  expect(enviado!.registros.find((x) => x.matriculaId === 11)?.situacao).toBe("Presente");
});
