// CONTRATO PENDENTE (ver ENDPOINTS_PENDENTES.md, "Disciplinas e professores da turma"): não existe no OpenAPI atual.
// Chamada real, isolada aqui; se o servidor ainda não tiver a rota, a tela mostra o 404 como "indisponível" (sem dado falso).
import { requisitar } from "../client";

export interface TurmaDisciplina { disciplinaId: number; disciplina?: string; professorId?: number | null; professor?: string; cargaHoraria?: number | null }
export interface DisciplinaDaTurmaEntrada { disciplinaId: number; professorId: number | null; cargaHoraria: number | null }

export const listarDisciplinasDaTurma = (turmaId: number, sinal?: AbortSignal) =>
  requisitar<TurmaDisciplina[]>("GET", `/api/v1/turmas/${turmaId}/disciplinas`, { sinal });
export const salvarDisciplinasDaTurma = (turmaId: number, itens: DisciplinaDaTurmaEntrada[]) =>
  requisitar<TurmaDisciplina[]>("PUT", `/api/v1/turmas/${turmaId}/disciplinas`, { corpo: { itens } });
export const listarDisciplinas = (q: string, page: number, sinal?: AbortSignal) =>
  requisitar<{ items?: { id?: number; nome?: string }[] | null }>("GET", "/api/v1/disciplinas", { consulta: { q, page, pageSize: 20, arquivado: false }, sinal });
