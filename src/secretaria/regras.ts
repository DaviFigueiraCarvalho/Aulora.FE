// Validação de UX e textos da secretaria. A regra é do servidor: aqui só se evita ida e volta e se explica o erro.
import { ErroApi, mensagemDeErro } from "@/api/client";
import type { FuncaoEscopo } from "@/api/auth";
import type { RegraMedia, RegraRecuperacao, SituacaoAluno } from "@/api/secretaria";
import { podeFazer } from "@/auth/permissoes";

export const CODIGO_TURMA_LOTADA = "turma-lotada";
export const CODIGO_ALUNO_COM_DEBITO = "aluno-com-debito";

/** Esconder/mostrar é conveniência; o servidor decide (403). */
export const podeGerirSecretaria = (f: readonly FuncaoEscopo[] | null | undefined) =>
  podeFazer(f, "Secretaria") || podeFazer(f, "Diretor") || podeFazer(f, "TI");
/** O servidor só aceita liberação de vaga/débito de Direção ou TI. */
export const podeLiberar = (f: readonly FuncaoEscopo[] | null | undefined) => podeFazer(f, "Diretor") || podeFazer(f, "TI");

export const SITUACOES: readonly SituacaoAluno[] = ["Ativo", "Inativo", "Transferido", "Visitante"];

// ---- datas (dd/mm/aaaa <-> aaaa-mm-dd) ----
export function dataBrParaIso(s: string): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s.trim());
  if (!m) return null;
  const [d, mo, a] = [m[1]!, m[2]!, m[3]!];
  const dt = new Date(Date.UTC(+a, +mo - 1, +d));
  return dt.getUTCFullYear() === +a && dt.getUTCMonth() === +mo - 1 && dt.getUTCDate() === +d ? `${a}-${mo}-${d}` : null;
}
export const isoParaBr = (iso?: string | null) => (iso && /^\d{4}-\d{2}-\d{2}/.test(iso) ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}` : "");
/** Digitando "01011990" vira "01/01/1990". */
export function mascaraData(s: string): string {
  const d = s.replace(/\D/g, "").slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}` : d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

// ---- CPF (conferência de digitação; o servidor valida de verdade) ----
export const soDigitos = (s: string) => s.replace(/\D/g, "");
export function mascaraCpf(s: string): string {
  const d = soDigitos(s).slice(0, 11);
  return d.replace(/^(\d{3})(\d)/, "$1.$2").replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3").replace(/\.(\d{3})(\d)/, ".$1-$2");
}
export function cpfConfere(s: string): boolean {
  const d = soDigitos(s);
  if (d.length !== 11 || /^(\d)\1+$/.test(d)) return false;
  const dv = (n: number) => { let soma = 0; for (let i = 0; i < n; i++) soma += Number(d.charAt(i)) * (n + 1 - i); const r = (soma * 10) % 11; return r === 10 ? 0 : r; };
  return dv(9) === Number(d.charAt(9)) && dv(10) === Number(d.charAt(10));
}

// ---- turma ----
/** Espelha o servidor (`NomePersonalizado ?? "{série} {rótulo}"`) só para pré-visualizar; o nome oficial vem da resposta. */
export const nomeDaTurma = (serie: string, rotulo: string, personalizado?: string) =>
  (personalizado?.trim() || `${serie.trim()} ${rotulo.trim()}`).trim();
export const rotulosDoTexto = (s: string) => [...new Set(s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean))];

// ---- calendário ----
export const ROTULO_REGRA: Record<RegraMedia, string> = { Aritmetica: "Média aritmética", Ponderada: "Média ponderada pelos pesos", SomaPontos: "Soma de pontos" };
export const ROTULO_RECUPERACAO: Record<RegraRecuperacao, string> = {
  Nenhuma: "Sem recuperação", SubstituiSeMaior: "A recuperação substitui a média se for maior", MediaComRecuperacao: "Média entre o período e a recuperação",
};
export const numeroBr = (s: string): number | null => { const n = Number(s.trim().replace(",", ".")); return s.trim() !== "" && Number.isFinite(n) ? n : null; };

/** Erros de período antes de enviar: nome, datas válidas, início ≤ fim, sem sobreposição, peso > 0. Índice → mensagem. */
type PeriodoIn = { nome?: string | null; inicio?: string; fim?: string; peso?: number };
export function validarPeriodos(ps: readonly PeriodoIn[]): Record<number, string> {
  const e: Record<number, string> = {};
  const ord = ps.map((p, i) => ({ p, i })).filter(({ p }) => p.inicio && p.fim).sort((a, b) => (a.p.inicio ?? "").localeCompare(b.p.inicio ?? ""));
  ps.forEach((p, i) => {
    if (!p.nome?.trim()) e[i] = "Dê um nome ao período.";
    else if (!p.inicio || !p.fim) e[i] = "Informe início e fim (dd/mm/aaaa).";
    else if (p.inicio > p.fim) e[i] = "O fim deve ser depois do início.";
    else if (!((p.peso ?? 0) > 0)) e[i] = "O peso deve ser maior que zero.";
  });
  for (let k = 1; k < ord.length; k++) {
    const a = ord[k]!, b = ord[k - 1]!;
    if ((a.p.inicio ?? "") <= (b.p.fim ?? "") && !e[a.i]) e[a.i] = "As datas se sobrepõem às do período anterior.";
  }
  return e;
}
/** O efeito de salvar, em uma frase, para mostrar antes do botão. */
export function efeitoDoEsquema(c: { periodos: readonly PeriodoIn[]; regra: RegraMedia; recuperacao: RegraRecuperacao; notaMinima?: number | null; frequenciaMinima?: number | null }): string {
  const n = c.periodos.length;
  const pesos = c.regra === "Ponderada" ? ` (pesos ${c.periodos.map((p) => String(p.peso ?? 0).replace(".", ",")).join(" + ")})` : "";
  const min = [c.notaMinima != null ? `média mínima ${String(c.notaMinima).replace(".", ",")}` : "média mínima padrão da escola", c.frequenciaMinima != null ? `frequência mínima ${String(c.frequenciaMinima).replace(".", ",")}%` : "frequência mínima padrão da escola"].join(", ");
  return `${n === 1 ? "1 período" : `${n} períodos`}. ${ROTULO_REGRA[c.regra]}${pesos}. ${ROTULO_RECUPERACAO[c.recuperacao]}. ${min}.`;
}

// ---- erros do servidor (409/422) no campo ou na ação ----
export interface ErroDeForm { campos: Record<string, string>; geral: string | null; codigo?: string }
/** `mapa`: campo → expressão que reconhece o campo na mensagem do servidor (usada quando não vêm erros por campo). */
export function distribuirErro(e: unknown, mapa: Record<string, RegExp> = {}): ErroDeForm {
  const campos: Record<string, string> = {};
  if (e instanceof ErroApi && e.campos) {
    for (const [k, v] of Object.entries(e.campos)) { const nome = k.charAt(0).toLowerCase() + k.slice(1); if (v?.[0]) campos[nome] = v[0]; }
    if (Object.keys(campos).length) return { campos, geral: null, codigo: e.codigo };
  }
  const msg = mensagemDeErro(e);
  if (e instanceof ErroApi && (e.status === 409 || e.status === 422)) {
    for (const [campo, re] of Object.entries(mapa)) if (re.test(msg)) return { campos: { [campo]: msg }, geral: null, codigo: e.codigo };
  }
  return { campos, geral: msg, codigo: e instanceof ErroApi ? e.codigo : undefined };
}
