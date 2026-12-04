// Web: nada persiste no navegador (decisão de segurança da Fase 10). Sem fila local: o envio é imediato e, se falhar, a tela mantém o dado e avisa.
import type { Banco } from "./tipos";

const nada = async () => undefined;
export const banco: Banco = {
  persistente: false,
  filaListar: async () => [], filaGravar: nada, filaRemover: nada,
  cacheLer: async <T,>() => undefined as T | undefined, cacheGravar: nada,
  metaLer: async () => null, metaGravar: nada, limparLeitura: nada,
};
