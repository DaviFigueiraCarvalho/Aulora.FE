// PROTÓTIPO DESCARTÁVEL (Fase 1). Cálculo só para a demonstração do mapão; NÃO é o src/domain real
// (Fase 6 substitui, com pesos/mínimos vindos da API). Valores abaixo são as decisões do dono.
export const NOTA_MAXIMA = 10;
export const MEDIA_MINIMA = 6;
export const FREQUENCIA_MINIMA = 75;
export const CASAS = 1;

export type Nota = number | null;

export function media(notas: readonly Nota[]): number | null {
  const v = notas.filter((n): n is number => n !== null);
  if (!v.length) return null;
  const f = 10 ** CASAS;
  return Math.round((v.reduce((a, b) => a + b, 0) / v.length) * f) / f;
}

/** Média lançada direto prevalece sobre a calculada; apagá-la volta ao cálculo das atividades. */
export function mediaFinal(notas: readonly Nota[], direta: Nota): number | null {
  return direta ?? media(notas);
}

export function frequencia(faltas: number, aulas: number): number {
  return aulas <= 0 ? 100 : Math.round((1 - faltas / aulas) * 1000) / 10;
}

export function limiteFaltas(aulas: number): number {
  return Math.floor((aulas * (100 - FREQUENCIA_MINIMA)) / 100);
}

/** Aceita "7,5" ou "7.5". Vazio → null (apaga). Fora de 0–10 ou não numérico → undefined (inválido). */
export function lerNota(texto: string): Nota | undefined {
  const t = texto.trim().replace(",", ".");
  if (t === "") return null;
  if (!/^\d{1,2}(\.\d{1,2})?$/.test(t)) return undefined;
  const n = Number(t);
  if (n < 0 || n > NOTA_MAXIMA) return undefined;
  const f = 10 ** CASAS;
  return Math.round(n * f) / f;
}

export function lerFalta(texto: string, aulas: number): number | undefined {
  const t = texto.trim();
  if (t === "") return 0;
  if (!/^\d{1,3}$/.test(t)) return undefined;
  const n = Number(t);
  return n > aulas ? undefined : n;
}

export function formatarNota(n: Nota): string {
  return n === null ? "" : n.toFixed(CASAS).replace(".", ",");
}
