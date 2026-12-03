// CacheStore em expo-sqlite (celular e web). Banco separado do banco de dados do diário.
import { openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { normalizar, type CacheStore } from "./selectOffline";

let banco: Promise<SQLiteDatabase> | null = null;
const abrir = () =>
  (banco ??= openDatabaseAsync("aulora-selects.db").then(async (db) => {
    await db.execAsync(
      "CREATE TABLE IF NOT EXISTS smart_cache (chave TEXT NOT NULL, id TEXT NOT NULL, numerico INTEGER NOT NULL, nome TEXT NOT NULL, busca TEXT NOT NULL, PRIMARY KEY (chave, id));",
    );
    return db;
  }));

export const sqliteStore: CacheStore = {
  async gravar(chave, itens) {
    const db = await abrir();
    await db.withTransactionAsync(async () => {
      for (const i of itens) {
        await db.runAsync(
          "INSERT OR REPLACE INTO smart_cache (chave, id, numerico, nome, busca) VALUES (?, ?, ?, ?, ?)",
          chave, String(i.id), typeof i.id === "number" ? 1 : 0, i.name, normalizar(i.name),
        );
      }
    });
  },
  async buscar(chave, page, query, pageSize) {
    const db = await abrir();
    const q = `%${normalizar(query).replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const linhas = await db.getAllAsync<{ id: string; numerico: number; nome: string }>(
      "SELECT id, numerico, nome FROM smart_cache WHERE chave = ? AND busca LIKE ? ESCAPE '\\' ORDER BY busca LIMIT ? OFFSET ?",
      chave, q, pageSize, (page - 1) * pageSize,
    );
    return linhas.map((l) => ({ id: l.numerico ? Number(l.id) : l.id, name: l.nome }));
  },
};
