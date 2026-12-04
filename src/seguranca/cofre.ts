// Cache offline cifrado em repouso. Caminho escolhido: criptografia do BANCO (SQLCipher via expo-sqlite),
// chave aleatória de 256 bits gerada no aparelho e guardada no SecureStore (Keychain/Keystore). Nunca no código.
import * as SecureStore from "expo-secure-store";
import { getRandomBytes } from "expo-crypto";
import { deleteDatabaseAsync, openDatabaseAsync, type SQLiteDatabase } from "expo-sqlite";
import { cacheVencido } from "./regras";

const CHAVE = "aulora.cache.chave";
const SYNC = "aulora.cache.sync";
const BANCOS = "aulora.cache.bancos";
/** Dias sem sincronizar até apagar (decisão do dono: 14). */
export const DIAS_SEM_SINCRONIZAR = Number(process.env.EXPO_PUBLIC_CACHE_OFFLINE_DIAS) > 0 ? Number(process.env.EXPO_PUBLIC_CACHE_OFFLINE_DIAS) : 14;

export const chaveHex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
async function chave(): Promise<string> {
  let k = await SecureStore.getItemAsync(CHAVE);
  if (!k) { k = chaveHex(getRandomBytes(32)); await SecureStore.setItemAsync(CHAVE, k); }
  return k;
}
async function bancosAbertos(): Promise<string[]> { return JSON.parse((await SecureStore.getItemAsync(BANCOS)) ?? "[]") as string[]; }

/** Abre um banco do escopo do professor já cifrado. Todo banco com dado de aluno DEVE abrir por aqui. */
export async function abrirBancoCifrado(nome: string): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(nome);
  await db.execAsync(`PRAGMA key = "x'${await chave()}'";`);
  const lista = await bancosAbertos();
  if (!lista.includes(nome)) await SecureStore.setItemAsync(BANCOS, JSON.stringify([...lista, nome]));
  return db;
}
export const marcarSincronizado = (agora = Date.now()) => SecureStore.setItemAsync(SYNC, String(agora));

/** Logout, troca de escola ou vencimento: apaga bancos e a chave. */
export async function apagarCacheLocal(): Promise<void> {
  for (const nome of await bancosAbertos()) await deleteDatabaseAsync(nome).catch(() => {});
  await Promise.all([CHAVE, SYNC, BANCOS].map((k) => SecureStore.deleteItemAsync(k).catch(() => {})));
}
/** Ao abrir o app. */
export async function apagarSeVencido(agora = Date.now()): Promise<boolean> {
  const s = await SecureStore.getItemAsync(SYNC);
  if (!cacheVencido(agora, s ? Number(s) : null, DIAS_SEM_SINCRONIZAR)) return false;
  await apagarCacheLocal();
  return true;
}
