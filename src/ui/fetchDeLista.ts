export interface SmartSelectOption {
  id: number | string;
  name: string;
}

/** "João  Álvaro" -> "joao alvaro". Ignora acento e caixa; º (ordinal) e ° (grau) valem como "o", pois no teclado se confundem. */
export const normalizar = (s: string) =>
  s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/°/g, "o").toLowerCase().replace(/\s+/g, " ").trim();

/** Atalho para listas pequenas e fixas: pagina e filtra em memória. */
export function fetchDeLista(nomes: readonly string[], pageSize = 10) {
  return async (page: number, query: string): Promise<SmartSelectOption[]> => {
    const q = normalizar(query);
    const todos = nomes.map((name, id) => ({ id, name })).filter((o) => !q || normalizar(o.name).includes(q));
    return todos.slice((page - 1) * pageSize, page * pageSize);
  };
}
