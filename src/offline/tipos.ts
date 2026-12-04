import type { ItemFila } from "./regras";

export interface Banco {
  /** `false` (web): nada é guardado; o envio é imediato e a falha volta para a tela. */
  persistente: boolean;
  filaListar(): Promise<ItemFila[]>;
  filaGravar(i: ItemFila): Promise<void>;
  filaRemover(id: string): Promise<void>;
  cacheLer<T>(chave: string): Promise<T | undefined>;
  cacheGravar(chave: string, v: unknown): Promise<void>;
  metaLer(k: string): Promise<string | null>;
  metaGravar(k: string, v: string): Promise<void>;
  limparLeitura(): Promise<void>;
}
