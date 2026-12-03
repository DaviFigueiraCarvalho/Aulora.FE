// Bypass offline do SmartSelect: o que a API devolve é guardado no aparelho; sem rede, a busca é feita no que foi guardado.
import { normalizar, type SmartSelectOption } from "./fetchDeLista";

export { normalizar };

export interface CacheStore {
  /** Guarda/atualiza os itens da lista `chave` (upsert por id). */
  gravar(chave: string, itens: SmartSelectOption[]): Promise<void>;
  /** Busca local por nome (sem acento e sem diferenciar maiúsculas), ordenada por nome e paginada. */
  buscar(chave: string, page: number, query: string, pageSize: number): Promise<SmartSelectOption[]>;
}


/**
 * Envolve um fetchItems de API: online grava no cache e devolve; se a chamada falhar, responde do cache.
 * Se a lista nunca foi guardada (cache vazio e sem busca), repassa o erro original para a UI mostrar.
 */
export function comOffline(
  chave: string,
  online: (page: number, query: string) => Promise<SmartSelectOption[]>,
  store: CacheStore,
  pageSize = 10,
) {
  return async (page: number, query: string): Promise<SmartSelectOption[]> => {
    try {
      const itens = await online(page, query);
      void store.gravar(chave, itens).catch(() => {}); // cache é só reforço: falha dele não pode quebrar a busca
      return itens;
    } catch (erro) {
      const local = await store.buscar(chave, page, query, pageSize).catch(() => []);
      if (local.length > 0) return local;
      // vazio: ou a busca não achou nada no cache, ou a lista nunca foi guardada (aí o erro é o que importa)
      const guardada = await store.buscar(chave, 1, "", 1).catch(() => []);
      if (guardada.length === 0) throw erro;
      return local;
    }
  };
}
