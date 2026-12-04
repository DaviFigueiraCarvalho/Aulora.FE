// Visibilidade apenas: quem decide é o servidor (regra 11).
import type { Funcao, FuncaoEscopo, UsuarioAtual } from "@/api/auth";

export type Perfil = "professor" | "secretaria" | "coordenacao" | "direcao";
export const PERFIL_DA_FUNCAO: Partial<Record<Funcao, Perfil>> = {
  Professor: "professor", Secretaria: "secretaria", Coordenador: "coordenacao", Diretor: "direcao", TI: "direcao",
};
/** Do mais alto ao mais baixo; o primeiro disponível é o inicial. */
const ORDEM: Perfil[] = ["direcao", "coordenacao", "secretaria", "professor"];

export function perfisDe(funcoes: readonly FuncaoEscopo[] | null | undefined): Perfil[] {
  const tem = new Set((funcoes ?? []).map((f) => PERFIL_DA_FUNCAO[f.funcao as Funcao]).filter(Boolean));
  return ORDEM.filter((p) => tem.has(p));
}

/** `escopoId` omitido = qualquer escopo daquela função. Só para mostrar/ocultar. */
export function podeFazer(funcoes: readonly FuncaoEscopo[] | null | undefined, funcao: Funcao, escopo?: { tipo: FuncaoEscopo["escopo"]; id?: number | null }): boolean {
  return (funcoes ?? []).some((f) =>
    f.funcao === funcao && (!escopo || (f.escopo === "Escola" || (f.escopo === escopo.tipo && (escopo.id == null || f.escopoId === escopo.id)))));
}
export const perfilInicial = (u: UsuarioAtual): Perfil | null => perfisDe(u.funcoes)[0] ?? null;
