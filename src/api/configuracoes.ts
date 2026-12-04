import type { components } from "./schema";
import { requisitar } from "./client";

export type Configuracao = components["schemas"]["ConfiguracaoResponse"];
/** Só a Direção (L3) lê o registro; ver ENDPOINTS_PENDENTES.md. */
export const configuracoes = (sinal?: AbortSignal) => requisitar<Configuracao[]>("GET", "/api/v1/configuracoes", { sinal });
