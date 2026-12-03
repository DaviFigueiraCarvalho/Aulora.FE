// Busca por API para o SmartSelect (equivalente ao fetchItems com querySearch do ICR).
// Padrão do Aulora: GET {caminho}?page=1&pageSize=10&q=texto -> { items, page, pageSize, total } (ou um array).
// Para a API do ICR: chaves { pagina: "pageNumber", tamanho: "pageQuantity", busca: "querySearch" }.
import type { SmartSelectOption } from "./fetchDeLista";

export type Params = Record<string, string | number | boolean | null | undefined>;

export interface FetchDaApiOpcoes<T> {
  caminho: string;
  mapear: (item: T) => SmartSelectOption;
  /** Filtros fixos além de página e busca (ex.: { ativo: true }). */
  extras?: Params;
  pageSize?: number;
  chaves?: { pagina?: string; tamanho?: string; busca?: string };
  /** Cliente HTTP. Padrão: fetch em EXPO_PUBLIC_API_URL. Troque pelo cliente com token quando existir. */
  get?: (url: string) => Promise<unknown>;
}

export function montarUrl(caminho: string, params: Params): string {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") qs.append(k, String(v));
  const s = qs.toString();
  return s ? `${caminho}?${s}` : caminho;
}

async function getPadrao(url: string): Promise<unknown> {
  const base = process.env.EXPO_PUBLIC_API_URL ?? "";
  const r = await fetch(base + url, { headers: { Accept: "application/json" } });
  if (!r.ok) throw new Error(`Falha ao buscar (${r.status})`);
  return r.json();
}

export function fetchDaApi<T>(o: FetchDaApiOpcoes<T>) {
  const { pagina = "page", tamanho = "pageSize", busca = "q" } = o.chaves ?? {};
  const pageSize = o.pageSize ?? 10;
  const get = o.get ?? getPadrao;
  return async (page: number, query: string): Promise<SmartSelectOption[]> => {
    const url = montarUrl(o.caminho, { ...o.extras, [pagina]: page, [tamanho]: pageSize, [busca]: query.trim() });
    const r = (await get(url)) as { items?: T[] } | T[];
    const lista = Array.isArray(r) ? r : (r.items ?? []);
    return lista.map(o.mapear);
  };
}
