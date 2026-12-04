// Cache por consulta do mapão: abre na hora com o que já foi visto e revalida; toda escrita invalida a turma.
const itens = new Map<string, unknown>();
export const lerCache = <T>(chave: string): T | undefined => itens.get(chave) as T | undefined;
export const gravarCache = (chave: string, v: unknown) => { itens.set(chave, v); };
/** Chaves começam por `turmaId:`; invalida tudo da turma (ou tudo, sem argumento). */
export function invalidar(turmaId?: number) {
  for (const k of [...itens.keys()]) if (turmaId === undefined || k.startsWith(`${turmaId}:`)) itens.delete(k);
}
/** Logout / troca de escola: nada de dado de aluno sobra em memória. */
export const limparCache = () => itens.clear();
