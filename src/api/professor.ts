// Aulas, chamada, avaliações e notas do professor (Fase 5). Tipos vêm do schema gerado.
import type { components } from "./schema";
import { requisitar } from "./client";
import type { Pagina } from "./secretaria";

type S = components["schemas"];
export type Aula = S["AulaResponse"];
export type Presenca = S["PresencaResponse"];
export type SituacaoPresenca = S["SituacaoPresenca"];
export type RegistroChamada = S["RegistroChamadaRequest"];
export type ResumoChamada = S["ChamadaResumoResponse"];
export type Avaliacao = S["AvaliacaoResponse"];
export type Nota = S["NotaResponse"];
export type Esquema = S["EsquemaResponse"];
type Sinal = AbortSignal | undefined;
const v1 = "/api/v1";

export const aulasDoDia = (data: string, sinal?: Sinal) => requisitar<Aula[]>("GET", `${v1}/aulas/do-dia`, { consulta: { data }, sinal });
export const listarAulas = (c: { de?: string; ate?: string; turmaId?: number; page?: number }, sinal?: Sinal) =>
  requisitar<Pagina<Aula>>("GET", `${v1}/aulas`, { consulta: { pageSize: 100, ...c }, sinal });
export const criarAula = (corpo: S["CriarAulaRequest"]) => requisitar<Aula>("POST", `${v1}/aulas`, { corpo });
export const atualizarAula = (id: number, corpo: S["AtualizarAulaRequest"]) => requisitar<Aula>("PUT", `${v1}/aulas/${id}`, { corpo });
export const resumoDeAulas = (c: { turmaId: number; disciplinaId: number; periodoId: number }, sinal?: Sinal) =>
  requisitar<S["ResumoAulasResponse"]>("GET", `${v1}/aulas/resumo`, { consulta: c, sinal });

export const obterChamada = (aulaId: number, page: number, sinal?: Sinal) =>
  requisitar<Pagina<Presenca>>("GET", `${v1}/aulas/${aulaId}/chamada`, { consulta: { page, pageSize: 100 }, sinal });
export const lancarChamada = (aulaId: number, registros: RegistroChamada[], motivo?: string) =>
  requisitar<ResumoChamada>("PUT", `${v1}/aulas/${aulaId}/chamada`, { corpo: { registros, motivo: motivo || null } });

export const listarAvaliacoes = (c: { turmaId: number; disciplinaId: number; periodoId: number }, sinal?: Sinal) =>
  requisitar<Pagina<Avaliacao>>("GET", `${v1}/avaliacoes`, { consulta: { ...c, pageSize: 100 }, sinal });
export const listarNotas = (avaliacaoId: number, page: number, sinal?: Sinal) =>
  requisitar<Pagina<Nota>>("GET", `${v1}/avaliacoes/${avaliacaoId}/notas`, { consulta: { page, pageSize: 100 }, sinal });
export const lancarLote = (avaliacaoId: number, notas: S["NotaItemRequest"][], motivo?: string) =>
  requisitar<unknown>("PUT", `${v1}/avaliacoes/${avaliacaoId}/notas`, { corpo: { notas, motivo: motivo || null } });
export const desfazerNota = (avaliacaoId: number, matriculaId: number, motivo: string) =>
  requisitar<Nota>("POST", `${v1}/avaliacoes/${avaliacaoId}/notas/${matriculaId}/desfazer`, { corpo: { motivo } });
