// Sincronização offline do professor (RNF-01, APP-06). Contrato CONFIRMADO no OpenAPI: lotes idempotentes (até 200), avisos de conflito e deltas.
import type { components } from "./schema";
import { requisitar } from "./client";

type S = components["schemas"];
export type SyncItem = S["SyncItemRequest"];
export type SyncResposta = S["SyncLoteResponse"];
export type SyncAviso = S["SyncAvisoResponse"];
const v1 = "/api/v1/sync";

export const enviarLote = (itens: SyncItem[]) => requisitar<SyncResposta>("POST", `${v1}/lotes`, { corpo: { itens } });
export const avisosDeSync = (desde: string | null, page: number) =>
  requisitar<S["SyncAvisoResponsePagedResult"]>("GET", `${v1}/avisos`, { consulta: { desde, page, pageSize: 50 } });
export const deltaTurmas = (desde: string | null, page: number) => requisitar<S["TurmaResponseDeltaResponse"]>("GET", `${v1}/turmas`, { consulta: { desde, page, pageSize: 100 } });
export const deltaAlunos = (desde: string | null, page: number) => requisitar<S["EnturmadoDeltaResponseDeltaResponse"]>("GET", `${v1}/alunos`, { consulta: { desde, page, pageSize: 100 } });
export const deltaAvaliacoes = (desde: string | null, page: number) => requisitar<S["AvaliacaoResponseDeltaResponse"]>("GET", `${v1}/avaliacoes`, { consulta: { desde, page, pageSize: 100 } });
