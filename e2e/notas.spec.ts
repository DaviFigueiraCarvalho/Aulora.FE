import { expect, test } from "@playwright/test";
import { entrar, simular, vazio } from "./api";
import { rotasDeNotas } from "./dados";

test("notas: lança a nota de um aluno e envia", async ({ page }) => {
  const gravadas: { tipo: string; matriculaId: number; valor: number }[] = [];
  const api = await simular(page, "Professor", { "GET /api/v1/aulas/do-dia": vazio, ...rotasDeNotas({ json: (r, c, s) => api.json(r, c, s), pag: (i) => api.pag(i) }, gravadas) });
  await entrar(page);
  await page.goto("/professor/notas/21?turmaId=3&disciplinaId=2&periodoId=9&esquemaId=5");
  await expect(page.getByRole("heading", { name: "Prova 1" })).toBeVisible();
  const campo = page.getByLabel("Nota de Bruno Lima");
  await campo.fill("7,5");
  await page.getByRole("button", { name: /^Salvar/ }).click();
  await expect.poll(() => gravadas.find((g) => g.matriculaId === 12)?.valor).toBe(7.5);
});

test("notas: valor fora da escala bloqueia o salvamento", async ({ page }) => {
  const api = await simular(page, "Professor", { "GET /api/v1/aulas/do-dia": vazio, ...rotasDeNotas({ json: (r, c, s) => api.json(r, c, s), pag: (i) => api.pag(i) }) });
  await entrar(page);
  await page.goto("/professor/notas/21?turmaId=3&disciplinaId=2&periodoId=9&esquemaId=5");
  await page.getByLabel("Nota de Bruno Lima").fill("11");
  await expect(page.getByText(/Use um número de 0 a 10/)).toBeVisible();
});

test("média direta: lança só a média do período", async ({ page }) => {
  let corpo: { medias: { matriculaId: number; valor: number }[] } | null = null;
  const api = await simular(page, "Professor", {
    "GET /api/v1/aulas/do-dia": vazio,
    ...rotasDeNotas({ json: (r, c, s) => api.json(r, c, s), pag: (i) => api.pag(i) }),
    "PUT /api/v1/avaliacoes/media-direta": (r) => { corpo = r.request().postDataJSON(); return api.json(r, []); },
  });
  await entrar(page);
  await page.goto("/professor/notas/0?turmaId=3&disciplinaId=2&periodoId=9&esquemaId=5");
  await expect(page.getByRole("heading", { name: "Média do período" })).toBeVisible();
  await page.getByLabel("Nota de Bruno Lima").fill("8");
  await page.getByRole("button", { name: "Salvar média" }).click();
  await expect.poll(() => corpo?.medias[0]).toMatchObject({ matriculaId: 12, valor: 8 });
});
