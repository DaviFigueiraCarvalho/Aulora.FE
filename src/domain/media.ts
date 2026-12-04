// Espelho de Aulora.Domain/Calendario/CalculadoraMedia.cs (RN-03). Só PRÉVIA/uso offline: o resultado oficial é o do servidor.
// Pesos, mínimos, regra e casas vêm da API (esquema do período); nada é fixo aqui.
export type RegraMedia = "Aritmetica" | "Ponderada" | "SomaPontos";
export type RegraRecuperacao = "Nenhuma" | "SubstituiSeMaior" | "MediaComRecuperacao";
export interface Parametros { regra: RegraMedia; recuperacao: RegraRecuperacao; notaMinima: number; frequenciaMinima: number; casas: number }
export interface NotaCalculo { valor: number; peso: number; recuperacao: boolean }
export interface PeriodoCalculo { media: number | null; peso: number }
export type SituacaoParcial = "SemNotas" | "AcimaDaMinima" | "AbaixoDaMinima";
export type ResultadoFinal = "EmAndamento" | "Aprovado" | "Reprovado" | "ReprovadoPorFrequencia";

/** Meio sobe (AwayFromZero), como o servidor: 6,25 → 6,3 com 1 casa. */
export function arredondar(valor: number, casas: number): number {
  const f = 10 ** casas;
  return Math.round((valor + Number.EPSILON * Math.max(1, Math.abs(valor))) * f) / f;
}

const soma = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);

export function mediaPeriodo(notas: readonly NotaCalculo[], p: Parametros): number | null {
  const regulares = notas.filter((n) => !n.recuperacao);
  if (regulares.length === 0) return null;
  let media: number;
  if (p.regra === "Aritmetica") media = soma(regulares.map((n) => n.valor)) / regulares.length;
  else if (p.regra === "SomaPontos") media = soma(regulares.map((n) => n.valor));
  else {
    const pesos = soma(regulares.map((n) => n.peso));
    if (!(pesos > 0)) return null;
    media = soma(regulares.map((n) => n.valor * n.peso)) / pesos;
  }
  const rec = notas.filter((n) => n.recuperacao).map((n) => n.valor);
  if (rec.length > 0 && p.recuperacao !== "Nenhuma") {
    const r = Math.max(...rec);
    media = p.recuperacao === "SubstituiSeMaior" ? Math.max(media, r) : Math.max(media, (media + r) / 2);
  }
  return arredondar(media, p.casas);
}

export function resultadoParcial(media: number | null, p: Parametros): SituacaoParcial {
  return media === null ? "SemNotas" : media >= p.notaMinima ? "AcimaDaMinima" : "AbaixoDaMinima";
}

/** % de presença. `null` = nenhuma aula dada. Faltas fora de 0..aulas é erro de quem chama. */
export function frequencia(aulasDadas: number, faltas: number, casas: number): number | null {
  if (aulasDadas < 0 || faltas < 0 || faltas > aulasDadas) throw new RangeError("faltas fora de 0..aulas");
  return aulasDadas === 0 ? null : arredondar(((aulasDadas - faltas) * 100) / aulasDadas, casas);
}

export function mediaFinal(periodos: readonly PeriodoCalculo[], p: Parametros): number | null {
  if (periodos.length === 0 || periodos.some((x) => x.media === null)) return null;
  const m = periodos.map((x) => ({ media: x.media as number, peso: x.peso }));
  if (p.regra === "Aritmetica") return arredondar(soma(m.map((x) => x.media)) / m.length, p.casas);
  if (p.regra === "SomaPontos") return arredondar(soma(m.map((x) => x.media)), p.casas);
  const pesos = soma(m.map((x) => x.peso));
  return pesos > 0 ? arredondar(soma(m.map((x) => x.media * x.peso)) / pesos, p.casas) : null;
}

export function resultado(media: number | null, freq: number | null, p: Parametros): ResultadoFinal {
  if (media === null) return "EmAndamento";
  if (freq !== null && freq < p.frequenciaMinima) return "ReprovadoPorFrequencia";
  return media >= p.notaMinima ? "Aprovado" : "Reprovado";
}

/** Aceita "7,5" ou "7.5". Vazio → `null` (sem nota). Fora de 0..máximo, mais de 2 casas ou não numérico → `undefined` (inválido; o servidor decide de novo). */
export function lerNota(texto: string, maximo: number, casas = 2): number | null | undefined {
  const t = texto.trim().replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,3}(\.\d+)?$/.test(t)) return undefined;
  const n = Number(t);
  if (n < 0 || n > maximo || n !== Math.round(n * 10 ** casas) / 10 ** casas) return undefined;
  return n;
}

export const formatarNumero = (n: number | null | undefined, casas: number): string => (n == null ? "" : n.toFixed(casas).replace(".", ","));
