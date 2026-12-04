// Banco local do professor (nativo): fila de escrita + cache de leitura, CIFRADO (SQLCipher, chave no SecureStore) via `abrirBancoCifrado`.
// Tudo é JSON em três tabelas simples; o SQL fica só aqui.
import { abrirBancoCifrado } from "@/seguranca/cofre";
import type { ItemFila } from "./regras";
import type { Banco } from "./tipos";

const NOME = "aulora-offline.db";
let aberto: ReturnType<typeof abrirBancoCifrado> | null = null;
const db = () => (aberto ??= abrirBancoCifrado(NOME).then(async (d) => {
  await d.execAsync(
    "CREATE TABLE IF NOT EXISTS fila (id TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL);" +
    "CREATE TABLE IF NOT EXISTS cache (chave TEXT PRIMARY KEY NOT NULL, json TEXT NOT NULL);" +
    "CREATE TABLE IF NOT EXISTS meta (k TEXT PRIMARY KEY NOT NULL, v TEXT NOT NULL);",
  );
  return d;
}));

export const banco: Banco = {
  persistente: true,
  async filaListar() { return (await (await db()).getAllAsync<{ json: string }>("SELECT json FROM fila")).map((l) => JSON.parse(l.json) as ItemFila); },
  async filaGravar(i) { await (await db()).runAsync("INSERT OR REPLACE INTO fila (id, json) VALUES (?, ?)", i.id, JSON.stringify(i)); },
  async filaRemover(id) { await (await db()).runAsync("DELETE FROM fila WHERE id = ?", id); },
  async cacheLer<T>(chave: string) {
    const l = await (await db()).getFirstAsync<{ json: string }>("SELECT json FROM cache WHERE chave = ?", chave);
    return l ? (JSON.parse(l.json) as T) : undefined;
  },
  async cacheGravar(chave, v) { await (await db()).runAsync("INSERT OR REPLACE INTO cache (chave, json) VALUES (?, ?)", chave, JSON.stringify(v)); },
  async metaLer(k) { return (await (await db()).getFirstAsync<{ v: string }>("SELECT v FROM meta WHERE k = ?", k))?.v ?? null; },
  async metaGravar(k, v) { await (await db()).runAsync("INSERT OR REPLACE INTO meta (k, v) VALUES (?, ?)", k, v); },
  /** Vencimento do cache: apaga a leitura e os cursores; a fila NUNCA é apagada por prazo. */
  async limparLeitura() { await (await db()).execAsync("DELETE FROM cache; DELETE FROM meta WHERE k LIKE 'cursor:%';"); },
};
