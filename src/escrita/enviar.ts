// ÚNICO ponto de envio de escritas do professor (chamada, nota, conteúdo). Hoje envia direto (tudo online);
// a Fase 7 pluga a fila offline com `ligarDespacho`, sem tocar nas telas. O `id` (GUID de cliente) é o `id` do item de /sync/lotes.
import { randomUUID } from "expo-crypto";

export type TipoEscrita = "Chamada" | "Nota" | "Conteudo";
export interface Escrita<T> { id: string; tipo: TipoEscrita; executar: () => Promise<T> }
export type Despacho = <T>(e: Escrita<T>) => Promise<T>;

const direto: Despacho = (e) => e.executar();
let despacho: Despacho = direto;
/** Fase 7: troca o envio direto pela fila. `null` volta ao direto. */
export const ligarDespacho = (d: Despacho | null) => { despacho = d ?? direto; };

export const novoId = (): string => randomUUID();

export function enviarEscrita<T>(tipo: TipoEscrita, executar: () => Promise<T>, id: string = novoId()): Promise<T> {
  return despacho({ id, tipo, executar });
}
