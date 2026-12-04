// Regras puras do mapão: monta colunas e linhas a partir do que o SERVIDOR devolveu. Nada aqui calcula média oficial.
import type { Avaliacao, Nota } from "@/api/professor";
import type { MapaoAluno, MapaoCelula, MapaoDisciplina } from "@/api/mapao";
import { formatarNumero, lerNota } from "@/domain/media";
import { motivoDePeriodoFechado } from "@/professor/regras";

/** professor lança; gestão (secretaria/direção/TI) corrige com motivo; coordenação só consulta. O servidor decide de verdade. */
export type ModoMapao = "professor" | "gestao" | "leitura";
export const modoDoPerfil = (perfil: string): ModoMapao => (perfil === "professor" ? "professor" : perfil === "coordenacao" ? "leitura" : "gestao");

/** Nome fixo que o servidor dá à avaliação da média direta (AvaliacaoService.NomeMediaDireta). */
export const NOME_MEDIA_DIRETA = "Média do período";

export interface Cel { texto: string; /** Valor numérico atual, para detectar "nada mudou" sem depender do arredondamento exibido. */ bruto?: number; alerta?: boolean; /** Linha pequena sob o valor: sinal que não depende de cor. */ sub?: string; /** Por que não dá para editar (célula editável travada). */ bloqueio?: string }
export interface Col { id: string; titulo: string; grupo?: string; largura: number; editavel?: boolean }
export interface Linha { id: string; matriculaId: number; nome: string; motivo?: string; alerta: boolean; celulas: Cel[] }
export interface Contexto { modo: ModoMapao; fechado: boolean; periodoNome?: string | null }

export function bloqueioDe(c: Contexto, tipo: "nota" | "media"): string | undefined {
  if (c.fechado) return motivoDePeriodoFechado(c.periodoNome);
  if (c.modo === "leitura") return "Seu perfil só consulta o mapão. Quem lança é o professor da disciplina.";
  if (tipo === "media" && c.modo === "gestao") return "A média direta é lançada pelo professor da disciplina. A gestão corrige notas das avaliações, com motivo.";
  return undefined;
}

const TEXTO_SITUACAO = { SemNotas: "Sem notas", AcimaDaMinima: "Na média", AbaixoDaMinima: "Abaixo da média" } as const;
export const textoSituacao = (s: MapaoCelula["situacao"]) => TEXTO_SITUACAO[s ?? "SemNotas"];

/** Motivo do destaque do aluno em texto, conforme as flags do servidor (MAP-07). */
export function motivoDoAluno(celulas: readonly MapaoCelula[]): string | undefined {
  const abaixo = celulas.filter((c) => c.abaixoDaMedia).length;
  const faltas = celulas.filter((c) => c.acimaDoLimiteDeFaltas).length;
  const parte = (n: number, um: string, varios: string) => (n === 0 ? null : celulas.length === 1 ? um : `${varios} em ${n} ${n === 1 ? "disciplina" : "disciplinas"}`);
  const r = [parte(abaixo, "Abaixo da média", "Abaixo da média"), parte(faltas, "Faltas acima do limite", "Faltas acima do limite")].filter(Boolean);
  return r.length ? r.join(" · ") : undefined;
}
const celulaDe = (a: MapaoAluno, disciplinaId: number) => (a.celulas ?? []).find((c) => c.disciplinaId === disciplinaId);
const num = (n: number | null | undefined, casas: number) => formatarNumero(n, casas);

// ---------- visão de uma disciplina: avaliações + média + faltas + frequência + situação ----------
export const colunasDaDisciplina = (avaliacoes: readonly Avaliacao[], c: Contexto): Col[] => [
  ...avaliacoes.filter((a) => a.nome !== NOME_MEDIA_DIRETA).map((a) => ({ id: `av:${a.id}`, titulo: `${a.nome}${a.recuperacao ? " (rec.)" : ""}`, largura: 92, editavel: true })),
  { id: "media", titulo: "Média", largura: 100, editavel: true },
  { id: "faltas", titulo: "Faltas", largura: 80 },
  { id: "freq", titulo: "Freq.", largura: 88 },
  { id: "situacao", titulo: "Situação", largura: 132 },
];

export function linhasDaDisciplina(
  alunos: readonly MapaoAluno[], disciplinaId: number, avaliacoes: readonly Avaliacao[],
  notas: ReadonlyMap<number, ReadonlyMap<number, Nota>>, c: Contexto, casas: number,
): Linha[] {
  const diretaId = avaliacoes.find((a) => a.nome === NOME_MEDIA_DIRETA)?.id;
  return alunos.map((a) => {
    const m = celulaDe(a, disciplinaId);
    const matriculaId = a.matriculaId!;
    const celulas: Cel[] = [
      ...avaliacoes.filter((x) => x.nome !== NOME_MEDIA_DIRETA).map((x) => {
        const n = notas.get(x.id!)?.get(matriculaId);
        return { texto: n && !n.anulada ? num(n.valor, casas) : "", bruto: n && !n.anulada ? n.valor : undefined, bloqueio: bloqueioDe(c, "nota"), sub: n?.editadaPelaGestao && !n.anulada ? "corrigida" : undefined };
      }),
      { texto: num(m?.media, casas), bruto: m?.media ?? undefined, alerta: m?.abaixoDaMedia, bloqueio: bloqueioDe(c, "media"),
        sub: m?.abaixoDaMedia ? "abaixo" : diretaId && notas.get(diretaId)?.get(matriculaId) && !notas.get(diretaId)!.get(matriculaId)!.anulada ? "direta" : undefined },
      { texto: m ? String(m.faltas ?? 0) : "" },
      { texto: m?.frequencia == null ? "" : `${num(m.frequencia, 0)}%`, alerta: m?.acimaDoLimiteDeFaltas, sub: m?.acimaDoLimiteDeFaltas ? "faltas demais" : undefined },
      { texto: textoSituacao(m?.situacao), alerta: m?.abaixoDaMedia },
    ];
    const motivo = m ? motivoDoAluno([m]) : undefined;
    return { id: String(matriculaId), matriculaId, nome: a.nome ?? "", motivo, alerta: !!motivo, celulas };
  });
}

// ---------- visão geral: média e frequência de cada disciplina (consulta) ----------
export const colunasGerais = (disciplinas: readonly MapaoDisciplina[]): Col[] =>
  disciplinas.flatMap((d) => [{ id: `m:${d.id}`, titulo: "Média", grupo: d.nome ?? "", largura: 96 }, { id: `f:${d.id}`, titulo: "Freq.", grupo: d.nome ?? "", largura: 84 }]);

export function linhasGerais(alunos: readonly MapaoAluno[], disciplinas: readonly MapaoDisciplina[], casas: number): Linha[] {
  return alunos.map((a) => {
    const cs = disciplinas.map((d) => celulaDe(a, d.id!));
    const motivo = motivoDoAluno(cs.filter((x): x is MapaoCelula => !!x));
    const celulas = cs.flatMap((m): Cel[] => [
      { texto: num(m?.media, casas), alerta: m?.abaixoDaMedia, sub: m?.abaixoDaMedia ? "abaixo" : undefined },
      { texto: m?.frequencia == null ? "" : `${num(m.frequencia, 0)}%`, alerta: m?.acimaDoLimiteDeFaltas, sub: m?.acimaDoLimiteDeFaltas ? "faltas demais" : undefined },
    ]);
    return { id: String(a.matriculaId), matriculaId: a.matriculaId!, nome: a.nome ?? "", motivo, alerta: !!motivo, celulas };
  });
}

// ---------- edição ----------
export type Edicao =
  | { tipo: "nada" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "limpar" }
  | { tipo: "valor"; valor: number };

/** Lê o texto digitado numa célula. Vazio sobre célula vazia = nada; vazio sobre célula preenchida = pedido de desfazer. `atual` = valor guardado no servidor. */
export function lerEdicao(texto: string, atual: number | undefined, maximo: number): Edicao {
  const v = lerNota(texto, maximo);
  if (v === undefined) return { tipo: "erro", mensagem: `Use um número de 0 a ${formatarNumero(maximo, 0)}, com até duas casas.` };
  if (v === null) return atual === undefined ? { tipo: "nada" } : { tipo: "limpar" };
  return v === atual ? { tipo: "nada" } : { tipo: "valor", valor: v };
}

/** Linhas visíveis de uma lista de altura fixa (virtualização): janela + folga, em blocos para não re-renderizar a cada pixel. */
export function janela(offset: number, viewport: number, altura: number, total: number, folga = 8): { de: number; ate: number } {
  const bloco = Math.max(1, Math.floor(folga / 2));
  const de = Math.max(0, Math.floor(offset / altura / bloco) * bloco - folga);
  const ate = Math.min(total, Math.ceil((offset + viewport) / altura) + folga);
  return { de, ate };
}
