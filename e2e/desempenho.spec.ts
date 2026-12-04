import { expect, test } from "@playwright/test";
import { entrar, hojeIso, simular } from "./api";

// RNF-08: lista da turma em ≤ 2 s em 4G simulado (rede do navegador estrangulada; a API é fixture com 150 ms de atraso, 40 alunos).
test("desempenho: abertura do app e lista da turma em 4G simulado", async ({ page, browserName }, info) => {
  test.skip(browserName !== "chromium" || info.project.name !== "celular", "medição só no celular, chromium");
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (9 * 1024 * 1024) / 8 });
  const alunos = Array.from({ length: 40 }, (_, i) => ({ matriculaId: 100 + i, alunoId: i, nome: `Aluno ${String(i + 1).padStart(2, "0")}`, situacao: "Ativo", inicio: "2026-02-01" }));
  const aula = { id: 7, turmaId: 3, disciplinaId: 2, data: hojeIso(), horario: "23:59:00", conteudo: null, chamadaFeita: false };
  const api = await simular(page, "Professor", {
    "GET /api/v1/aulas/do-dia": (r) => api.json(r, [aula]),
    "GET /api/v1/turmas/3": (r) => api.json(r, { id: 3, nomeExibido: "7º A" }),
    "GET /api/v1/aulas": (r) => api.json(r, api.pag([aula])),
    "GET /api/v1/turmas/3/alunos": (r) => api.json(r, api.pag(alunos)),
  });
  const t0 = Date.now();
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Entrar" })).toBeVisible();
  const abertura = Date.now() - t0;
  await entrar(page);
  await expect(page.getByRole("button", { name: "Fazer a chamada" })).toBeVisible();
  const t1 = Date.now();
  await page.getByRole("button", { name: "Fazer a chamada" }).click();
  await expect(page.getByRole("button", { name: /Aluno 01:/ })).toBeVisible();
  const lista = Date.now() - t1;
  console.log(`MEDIDA abertura=${abertura}ms lista=${lista}ms`);
  expect(abertura).toBeLessThan(5000);
  expect(lista).toBeLessThan(2000);
});
