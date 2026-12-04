// Fixtures de turma, período, avaliação e notas compartilhadas pelos e2e de notas e mapão.
import type { Route } from "@playwright/test";

type Api = { json: (r: Route, c: unknown, s?: number) => Promise<void>; pag: (i: unknown[]) => unknown };
const ano = new Date().getFullYear();
export const esquema = {
  id: 5, anoLetivoId: 1, segmentoId: 1, serieId: 1, nome: "Esquema teste", regra: "Aritmetica", recuperacao: "Nenhuma", notaMinima: 6, frequenciaMinima: 75,
  periodos: [{ id: 9, nome: "1º bimestre", inicio: `${ano}-01-01`, fim: `${ano}-12-31`, peso: 1, situacao: "Aberto" }],
};
export const alunos = [
  { matriculaId: 11, alunoId: 1, nome: "Ana Souza", situacao: "Ativo", inicio: `${ano}-02-01` },
  { matriculaId: 12, alunoId: 2, nome: "Bruno Lima", situacao: "Ativo", inicio: `${ano}-02-01` },
];
export const avaliacao = { id: 21, turmaId: 3, disciplinaId: 2, periodoId: 9, nome: "Prova 1", peso: 1, valorMaximo: 10, recuperacao: false, autorId: 1 };

/** Rotas comuns de turma/período/avaliação; `gravacoes` recebe os corpos enviados para conferência. */
export function rotasDeNotas(api: Api, gravacoes: unknown[] = []) {
  return {
    "GET /api/v1/anos-letivos": (r: Route) => api.json(r, api.pag([{ id: 1, ano }])),
    "GET /api/v1/turmas/3": (r: Route) => api.json(r, { id: 3, anoLetivoId: 1, serieId: 1, segmentoId: 1, nomeExibido: "7º A" }),
    "GET /api/v1/turmas/3/alunos": (r: Route) => api.json(r, api.pag(alunos)),
    "GET /api/v1/esquemas-periodos": (r: Route) => api.json(r, api.pag([esquema])),
    "GET /api/v1/esquemas-periodos/5": (r: Route) => api.json(r, esquema),
    "GET /api/v1/avaliacoes": (r: Route) => api.json(r, api.pag([avaliacao])),
    "GET /api/v1/avaliacoes/21/notas": (r: Route) => api.json(r, api.pag([{ matriculaId: 11, valor: 8, versao: 1, autorId: 1, origem: "Manual", anulada: false }])),
    "POST /api/v1/sync/lotes": (r: Route) => {
      const itens = r.request().postDataJSON().itens as { id: string }[];
      gravacoes.push(...itens);
      return api.json(r, { itens: itens.map((i) => ({ id: i.id, resultado: "Aceito" })), servidorEmUtc: new Date().toISOString() });
    },
  };
}
