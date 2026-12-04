import { expect, test, type Route } from "@playwright/test";
import { entrar, simular, vazio } from "./api";
import { alunos, rotasDeNotas } from "./dados";

test("mapão: mostra a grade, destaca em texto e edita uma nota", async ({ page }) => {
  let put: { valor?: number } | null = null;
  const ap = { json: (r: Route, c: unknown, s?: number) => api.json(r, c, s), pag: (i: unknown[]) => api.pag(i) };
  const api = await simular(page, "Professor", {
    "GET /api/v1/aulas/do-dia": vazio,
    ...rotasDeNotas(ap),
    "GET /api/v1/mapao": (r) => api.json(r, {
      turmaId: 3, periodoId: 9, notaMinima: 6, frequenciaMinima: 75, disciplinas: [{ id: 2, nome: "Matemática" }],
      alunos: api.pag(alunos.map((a, i) => ({ matriculaId: a.matriculaId, alunoId: a.alunoId, nome: a.nome,
        celulas: [{ disciplinaId: 2, media: i ? 4 : 8, situacao: "EmAndamento", aulasDadas: 10, faltas: i ? 5 : 0, frequencia: i ? 50 : 100, abaixoDaMedia: !!i, acimaDoLimiteDeFaltas: !!i }] }))),
    }),
    "PUT /api/v1/avaliacoes/21/notas/12": (r) => { put = r.request().postDataJSON(); return api.json(r, { matriculaId: 12, valor: put!.valor, versao: 1, autorId: 1, origem: "Manual", anulada: false }); },
  });
  await entrar(page);
  await page.goto("/professor/mapao?turmaId=3");
  await expect(page.getByText("Bruno Lima").first()).toBeVisible();
  await expect(page.getByText(/Abaixo da média|abaixo/i).first()).toBeVisible();
  await expect(page.getByText(/faltas demais|Faltas acima/i).first()).toBeVisible();
  await page.getByRole("button", { name: /Bruno Lima.*Prova 1.*Toque para editar/ }).click();
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await expect.poll(() => put?.valor).toBe(9);
});
