import { describe, expect, it } from "vitest";
import type { MapaoAluno, MapaoCelula } from "@/api/mapao";
import type { Avaliacao, Nota } from "@/api/professor";
import { bloqueioDe, colunasDaDisciplina, janela, lerEdicao, linhasDaDisciplina, linhasGerais, modoDoPerfil, motivoDoAluno, NOME_MEDIA_DIRETA, type Contexto } from "./regras";
import { gravarCache, invalidar, lerCache, limparCache } from "./cache";

const cel = (o: Partial<MapaoCelula> = {}): MapaoCelula => ({ disciplinaId: 1, media: 7, situacao: "AcimaDaMinima", aulasDadas: 20, faltas: 2, frequencia: 90, abaixoDaMedia: false, acimaDoLimiteDeFaltas: false, ...o });
const aluno = (id: number, c: MapaoCelula[]): MapaoAluno => ({ matriculaId: id, alunoId: id, nome: `Aluno ${id}`, celulas: c });
const av = (id: number, nome: string): Avaliacao => ({ id, nome, peso: 1, valorMaximo: 10, recuperacao: false });
const nota = (matriculaId: number, valor: number, o: Partial<Nota> = {}): Nota => ({ matriculaId, valor, versao: 1, anulada: false, editadaPelaGestao: false, ...o });
const aberto: Contexto = { modo: "professor", fechado: false, periodoNome: "1º bimestre" };

describe("edição de célula", () => {
  it("valor novo, igual, vazio e inválido", () => {
    expect(lerEdicao("7,5", 7, 10)).toEqual({ tipo: "valor", valor: 7.5 });
    expect(lerEdicao("7", 7, 10)).toEqual({ tipo: "nada" });
    expect(lerEdicao("", undefined, 10)).toEqual({ tipo: "nada" });
    expect(lerEdicao("", 7, 10)).toEqual({ tipo: "limpar" });
    expect(lerEdicao("11", 7, 10).tipo).toBe("erro");
    expect(lerEdicao("abc", undefined, 10).tipo).toBe("erro");
  });
  it("grava a nota digitada nas colunas de avaliação, nunca na média calculada", () => {
    const cols = colunasDaDisciplina([av(10, "Av1"), av(11, NOME_MEDIA_DIRETA)], aberto);
    expect(cols.map((c) => c.id)).toEqual(["av:10", "media", "faltas", "freq", "situacao"]);
    expect(cols.filter((c) => c.editavel).map((c) => c.id)).toEqual(["av:10", "media"]);
  });
});

describe("período fechado e perfis", () => {
  it("fechado trava toda célula editável e explica o porquê", () => {
    const m = bloqueioDe({ ...aberto, fechado: true }, "nota");
    expect(m).toMatch(/1º bimestre.*fechado/);
    const l = linhasDaDisciplina([aluno(1, [cel()])], 1, [av(10, "Av1")], new Map([[10, new Map([[1, nota(1, 8)]])]]), { ...aberto, fechado: true }, 1)[0]!;
    expect(l.celulas[0]!.bloqueio).toBe(m);
    expect(l.celulas[1]!.bloqueio).toBe(m);
  });
  it("professor edita; gestão edita nota mas não a média direta; coordenação só consulta", () => {
    expect(bloqueioDe(aberto, "nota")).toBeUndefined();
    expect(bloqueioDe(aberto, "media")).toBeUndefined();
    expect(bloqueioDe({ ...aberto, modo: "gestao" }, "nota")).toBeUndefined();
    expect(bloqueioDe({ ...aberto, modo: "gestao" }, "media")).toMatch(/professor/);
    expect(bloqueioDe({ ...aberto, modo: "leitura" }, "nota")).toMatch(/consulta/);
    expect(["professor", "secretaria", "coordenacao", "direcao"].map(modoDoPerfil)).toEqual(["professor", "gestao", "leitura", "gestao"]);
  });
});

describe("destaque (MAP-07) vem do servidor e tem texto", () => {
  it("abaixo da média e faltas acima do limite", () => {
    const l = linhasDaDisciplina([aluno(1, [cel({ media: 4, situacao: "AbaixoDaMinima", abaixoDaMedia: true, frequencia: 60, acimaDoLimiteDeFaltas: true })]), aluno(2, [cel()])], 1, [], new Map(), aberto, 1);
    expect(l[0]!.alerta).toBe(true);
    expect(l[0]!.motivo).toBe("Abaixo da média · Faltas acima do limite");
    expect(l[0]!.celulas.map((c) => c.sub)).toContain("abaixo");
    expect(l[0]!.celulas.map((c) => c.sub)).toContain("faltas demais");
    expect(l[1]!.alerta).toBe(false);
    expect(l[1]!.motivo).toBeUndefined();
  });
  it("não recalcula: usa a flag, não o número", () => {
    expect(motivoDoAluno([cel({ media: 1, abaixoDaMedia: false })])).toBeUndefined();
  });
  it("visão geral conta disciplinas", () => {
    const ds = [{ id: 1, nome: "Mat" }, { id: 2, nome: "Port" }];
    const l = linhasGerais([aluno(1, [cel({ disciplinaId: 1, abaixoDaMedia: true }), cel({ disciplinaId: 2, abaixoDaMedia: true })])], ds, 1);
    expect(l[0]!.motivo).toBe("Abaixo da média em 2 disciplinas");
    expect(l[0]!.celulas).toHaveLength(4);
  });
  it("média direta aparece marcada", () => {
    const l = linhasDaDisciplina([aluno(1, [cel()])], 1, [av(11, NOME_MEDIA_DIRETA)], new Map([[11, new Map([[1, nota(1, 7)]])]]), aberto, 1)[0]!;
    expect(l.celulas[0]!.sub).toBe("direta");
  });
});

describe("virtualização e cache", () => {
  it("janela cobre a viewport com folga e respeita limites", () => {
    expect(janela(0, 520, 52, 200)).toEqual({ de: 0, ate: 18 });
    const j = janela(5200, 520, 52, 200);
    expect(j.de).toBeLessThanOrEqual(100 - 8);
    expect(j.ate).toBeGreaterThanOrEqual(110);
    expect(janela(99999, 520, 52, 30).ate).toBe(30);
  });
  it("cache invalida só a turma escrita", () => {
    limparCache();
    gravarCache("1:2:3", "a"); gravarCache("10:2:3", "b");
    invalidar(1);
    expect(lerCache("1:2:3")).toBeUndefined();
    expect(lerCache("10:2:3")).toBe("b");
  });
});
