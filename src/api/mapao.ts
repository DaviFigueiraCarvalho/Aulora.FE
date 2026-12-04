// Mapão consolidado, exportação e fechamento de período (Fase 6). Tipos vêm do schema gerado; o cálculo é sempre do servidor.
import type { components } from "./schema";
import { requisitar, requisitarBytes } from "./client";

type S = components["schemas"];
export type Mapao = S["MapaoResponse"];
export type MapaoAluno = S["MapaoAluno"];
export type MapaoCelula = S["MapaoCelula"];
export type MapaoDisciplina = S["MapaoDisciplina"];
export type FormatoExportacao = S["FormatoExportacao"];
type Sinal = AbortSignal | undefined;
const v1 = "/api/v1";

export const consultarMapao = (c: { turmaId: number; periodoId: number; page: number; pageSize: number }, sinal?: Sinal) =>
  requisitar<Mapao>("GET", `${v1}/mapao`, { consulta: c, sinal });

export const exportarMapao = (c: { turmaId: number; periodoId: number; formato: FormatoExportacao }) =>
  requisitarBytes("GET", `${v1}/exportacoes/mapao`, { consulta: c });

export const fecharPeriodo = (esquemaId: number, periodoId: number) =>
  requisitar<S["EsquemaResponse"]>("POST", `${v1}/esquemas-periodos/${esquemaId}/periodos/${periodoId}/fechar`);
export const reabrirPeriodo = (esquemaId: number, periodoId: number, motivo: string) =>
  requisitar<S["EsquemaResponse"]>("POST", `${v1}/esquemas-periodos/${esquemaId}/periodos/${periodoId}/reabrir`, { corpo: { motivo } });

// Notas. Professor: individual e média direta. Gestão (secretaria/direção/TI): correção com motivo.
export const lancarNota = (avaliacaoId: number, matriculaId: number, corpo: S["LancarNotaRequest"]) =>
  requisitar<S["NotaResponse"]>("PUT", `${v1}/avaliacoes/${avaliacaoId}/notas/${matriculaId}`, { corpo });
export const corrigirNotaGestao = (avaliacaoId: number, matriculaId: number, corpo: S["CorrigirNotaGestaoRequest"]) =>
  requisitar<S["NotaResponse"]>("PUT", `${v1}/avaliacoes/${avaliacaoId}/notas/${matriculaId}/gestao`, { corpo });
export const lancarMediaDireta = (corpo: S["LancarMediaDiretaRequest"]) =>
  requisitar<S["NotaResponse"][]>("PUT", `${v1}/avaliacoes/media-direta`, { corpo });
