// Envio DIRETO (online) de escritas que o servidor só aceita na hora: correção da gestão, desfazer nota, edição no mapão.
// Chamada, nota e conteúdo do professor NÃO passam por aqui: vão para a fila offline (`src/offline/motor.ts`, `registrar`).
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
