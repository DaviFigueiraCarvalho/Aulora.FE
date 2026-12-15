// Regras puras da tela do professor: chamada, lote de notas, período. Sem React, testáveis.
import type { Aula, Esquema, Nota, Presenca, RegistroChamada, SituacaoPresenca } from "@/api/professor";
import type { Turma } from "@/api/secretaria";
import { lerNota, mediaPeriodo, type NotaCalculo, type Parametros } from "@/domain/media";

// ---------- datas ----------
export const isoLocal = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** "2026-12-04" → "sexta-feira, 4 de dezembro"; vazio se a data não vier. */
export function dataExtensa(iso?: string | null): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? "");
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }) : "";
}
export const horaCurta = (h?: string | null) => (h ?? "").slice(0, 5);
/** "7:30", "07:30", "0730" → "07:30"; inválido → null. */
export function lerHorario(t: string): string | null {
  const m = /^(\d{1,2})[:h]?(\d{2})$/.exec(t.trim());
  if (!m) return null;
  const [h, min] = [Number(m[1]), Number(m[2])];
  return h < 24 && min < 60 ? `${String(h).padStart(2, "0")}:${m[2]}` : null;
}

/** Próxima aula: a primeira sem chamada a partir de agora; senão a primeira sem chamada; senão null. */
export function proximaAula(aulas: readonly Aula[], agora: Date): Aula | null {
  const ord = [...aulas].sort((a, b) => horaCurta(a.horario).localeCompare(horaCurta(b.horario)));
  const hhmm = `${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
  const pend = ord.filter((a) => !a.chamadaFeita);
  return pend.find((a) => horaCurta(a.horario) >= hhmm) ?? pend[0] ?? null;
}

// ---------- chamada ----------
export interface Marca { situacao: SituacaoPresenca; justificativa: string }
export type Marcas = Record<number, Marca>;

/** Todos presentes por padrão; o que o servidor já tem (chamada feita) prevalece. */
export function marcasIniciais(matriculas: readonly number[], existentes: readonly Presenca[], chamadaFeita: boolean): Marcas {
  const m: Marcas = {};
  for (const id of matriculas) m[id] = { situacao: "Presente", justificativa: "" };
  if (chamadaFeita) for (const p of existentes) if (p.matriculaId != null && m[p.matriculaId]) m[p.matriculaId] = { situacao: p.situacao ?? "Presente", justificativa: p.justificativa ?? "" };
  return m;
}
const PRESENTE: Marca = { situacao: "Presente", justificativa: "" };
export const marcaDe = (m: Marcas, id: number): Marca => m[id] ?? PRESENTE;
export const alternarFalta = (m: Marcas, id: number): Marcas => ({ ...m, [id]: marcaDe(m, id).situacao === "Falta" ? PRESENTE : { ...marcaDe(m, id), situacao: "Falta" } });
export const definirMarca = (m: Marcas, id: number, parcial: Partial<Marca>): Marcas => ({ ...m, [id]: { ...marcaDe(m, id), ...parcial } });

export function resumoDaChamada(m: Marcas) {
  const v = Object.values(m);
  return { presentes: v.filter((x) => x.situacao === "Presente").length, faltas: v.filter((x) => x.situacao === "Falta").length, atrasos: v.filter((x) => x.situacao === "Atraso").length, total: v.length };
}
export const registrosDaChamada = (m: Marcas): RegistroChamada[] =>
  Object.entries(m).map(([id, x]) => ({ matriculaId: Number(id), situacao: x.situacao, justificativa: x.situacao === "Presente" ? null : x.justificativa.trim() || null }));

// ---------- período ----------
/** Esquema da turma: o da série, senão o do segmento, senão o geral do ano. */
export function esquemaDaTurma(esquemas: readonly Esquema[], t: Pick<Turma, "serieId" | "segmentoId">): Esquema | null {
  return esquemas.find((e) => e.serieId != null && e.serieId === t.serieId)
    ?? esquemas.find((e) => e.serieId == null && e.segmentoId != null && e.segmentoId === t.segmentoId)
    ?? esquemas.find((e) => e.serieId == null && e.segmentoId == null) ?? null;
}
/** Período que contém hoje; senão o primeiro aberto; senão o primeiro. */
export function periodoAtual(e: Esquema, hoje: string) {
  const ps = e.periodos ?? [];
  return ps.find((p) => (p.inicio ?? "") <= hoje && hoje <= (p.fim ?? "")) ?? ps.find((p) => p.situacao === "Aberto") ?? ps[0] ?? null;
}
export const motivoDePeriodoFechado = (nome?: string | null) =>
  `O período ${nome ?? ""} está fechado: notas e chamadas não podem mudar. Peça a reabertura à Direção, com um motivo.`.replace("  ", " ");
export const parametrosDe = (e: Esquema, casas: number): Parametros => ({
  regra: e.regra ?? "Aritmetica", recuperacao: e.recuperacao ?? "Nenhuma", notaMinima: e.notaMinima ?? 0, frequenciaMinima: e.frequenciaMinima ?? 0, casas,
});

// ---------- notas ----------
/** Rascunho = texto digitado por matrícula. Só entra no lote o que mudou e é válido. */
export type Rascunho = Record<number, string>;
export interface ItemLote { matriculaId: number; valor: number; versaoEsperada: number | null }

export function montarLote(rascunho: Rascunho, notas: ReadonlyMap<number, Nota>, maximo: number): { itens: ItemLote[]; invalidos: number[] } {
  const itens: ItemLote[] = [];
  const invalidos: number[] = [];
  for (const [k, texto] of Object.entries(rascunho)) {
    const id = Number(k);
    const v = lerNota(texto, maximo);
    if (v === undefined) { invalidos.push(id); continue; }
    if (v === null) continue; // vazio: nada a lançar (apagar é "Desfazer", com motivo)
    const atual = notas.get(id);
    if (atual && !atual.anulada && atual.valor === v) continue;
    itens.push({ matriculaId: id, valor: v, versaoEsperada: atual?.versao ?? null });
  }
  return { itens, invalidos };
}

/** Prévia da média do aluno: notas lançadas das outras avaliações + o que está digitado nesta. */
export function previaDaMedia(opts: {
  matriculaId: number; avaliacoes: readonly { id: number; peso: number; recuperacao: boolean }[]; notasPorAvaliacao: ReadonlyMap<number, ReadonlyMap<number, Nota>>;
  atualId: number; digitado: string | undefined; maximo: number; p: Parametros;
}): number | null {
  const lista: NotaCalculo[] = [];
  for (const a of opts.avaliacoes) {
    let valor: number | null | undefined;
    if (a.id === opts.atualId && opts.digitado !== undefined) valor = lerNota(opts.digitado, opts.maximo); // inválido ou vazio: fora da prévia
    else { const n = opts.notasPorAvaliacao.get(a.id)?.get(opts.matriculaId); valor = n && !n.anulada ? n.valor : null; }
    if (valor != null) lista.push({ valor, peso: a.peso, recuperacao: a.recuperacao });
  }
  return mediaPeriodo(lista, opts.p);
}

/** Aplica sobre as marcas o que o professor já lançou e ainda não foi confirmado (a tela mostra o que ele fez, não o dado velho do servidor). */
export function aplicarRegistros(m: Marcas, registros: readonly RegistroChamada[] | null | undefined): Marcas {
  const r = { ...m };
  for (const x of registros ?? []) if (x.matriculaId != null && x.matriculaId in r) r[x.matriculaId] = { situacao: x.situacao ?? "Presente", justificativa: x.justificativa ?? "" };
  return r;
}
