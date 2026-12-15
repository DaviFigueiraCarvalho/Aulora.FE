import { describe, expect, it } from "vitest";
import type { Esquema, Nota } from "@/api/professor";
import { dataExtensa, alternarFalta, definirMarca, esquemaDaTurma, lerHorario, marcasIniciais, montarLote, motivoDePeriodoFechado, parametrosDe, periodoAtual, previaDaMedia, proximaAula, registrosDaChamada, resumoDaChamada } from "./regras";

const aula = (id: number, horario: string, chamadaFeita = false) => ({ id, horario, chamadaFeita });

describe("início: próxima aula", () => {
  const aulas = [aula(1, "07:30:00", true), aula(2, "09:10:00"), aula(3, "10:30:00")];
  it("a primeira sem chamada a partir de agora", () => expect(proximaAula(aulas, new Date(2026, 2, 2, 9, 0))?.id).toBe(2));
  it("passou do horário: a primeira pendente", () => expect(proximaAula(aulas, new Date(2026, 2, 2, 15, 0))?.id).toBe(2));
  it("tudo feito ou sem aula: nenhuma", () => {
    expect(proximaAula([aula(1, "07:30:00", true)], new Date())).toBeNull();
    expect(proximaAula([], new Date())).toBeNull();
  });
  it("lê horário", () => { expect(lerHorario("7:30")).toBe("07:30"); expect(lerHorario("0730")).toBe("07:30"); expect(lerHorario("25:00")).toBeNull(); expect(lerHorario("")).toBeNull(); });
});

describe("fluxo da chamada", () => {
  const mats = Array.from({ length: 35 }, (_, i) => 100 + i);
  it("nasce com todos presentes; só tocar nas faltas; resumo e registros", () => {
    let m = marcasIniciais(mats, [], false);
    expect(resumoDaChamada(m)).toEqual({ presentes: 35, faltas: 0, atrasos: 0, total: 35 });
    m = alternarFalta(alternarFalta(m, 101), 120);
    m = definirMarca(m, 105, { situacao: "Atraso" });
    m = definirMarca(m, 101, { justificativa: " atestado " });
    expect(resumoDaChamada(m)).toEqual({ presentes: 32, faltas: 2, atrasos: 1, total: 35 });
    const r = registrosDaChamada(m);
    expect(r).toHaveLength(35);
    expect(r.find((x) => x.matriculaId === 101)).toEqual({ matriculaId: 101, situacao: "Falta", justificativa: "atestado" });
    expect(r.find((x) => x.matriculaId === 100)).toEqual({ matriculaId: 100, situacao: "Presente", justificativa: null });
  });
  it("tocar de novo na falta desfaz e limpa a justificativa", () => {
    let m = marcasIniciais([1], [], false);
    m = definirMarca(alternarFalta(m, 1), 1, { justificativa: "x" });
    expect(alternarFalta(m, 1)[1]).toEqual({ situacao: "Presente", justificativa: "" });
  });
  it("chamada já feita: o que o servidor tem prevalece; chamada nova ignora o que vier", () => {
    const ex = [{ matriculaId: 1, situacao: "Falta" as const, justificativa: "dor" }];
    expect(marcasIniciais([1, 2], ex, true)[1]?.situacao).toBe("Falta");
    expect(marcasIniciais([1, 2], ex, true)[2]?.situacao).toBe("Presente");
    expect(marcasIniciais([1, 2], ex, false)[1]?.situacao).toBe("Presente");
  });
});

const nota = (matriculaId: number, valor: number, versao = 1, anulada = false): Nota => ({ matriculaId, valor, versao, anulada });
describe("lote de notas", () => {
  const atuais = new Map([[1, nota(1, 7)], [2, nota(2, 5, 3)]]);
  it("só o que mudou e é válido; bloqueia inválido; vazio não envia", () => {
    const { itens, invalidos } = montarLote({ 1: "7,0", 2: "8,5", 3: "9", 4: "11", 5: "", 6: "x" }, atuais, 10);
    expect(itens).toEqual([{ matriculaId: 2, valor: 8.5, versaoEsperada: 3 }, { matriculaId: 3, valor: 9, versaoEsperada: null }]);
    expect(invalidos.sort()).toEqual([4, 6]);
  });
  it("nota anulada volta a ser lançável com o mesmo valor", () => {
    expect(montarLote({ 1: "7" }, new Map([[1, nota(1, 7, 2, true)]]), 10).itens).toHaveLength(1);
  });
  it("escala 100 vinda da avaliação", () => expect(montarLote({ 1: "85" }, new Map(), 100).itens[0]?.valor).toBe(85));
});

describe("prévia da média (o oficial é o do servidor)", () => {
  const esq: Esquema = { regra: "Aritmetica", recuperacao: "Nenhuma", notaMinima: 6, frequenciaMinima: 75, periodos: [] };
  const p = parametrosDe(esq, 1);
  const avs = [{ id: 10, peso: 1, recuperacao: false }, { id: 11, peso: 1, recuperacao: false }];
  const base = new Map([[10, new Map([[1, nota(1, 8)]])], [11, new Map()]]);
  it("junta a nota salva com o digitado", () => expect(previaDaMedia({ matriculaId: 1, avaliacoes: avs, notasPorAvaliacao: base, atualId: 11, digitado: "5,5", maximo: 10, p })).toBe(6.8));
  it("texto inválido ou vazio fica fora", () => {
    expect(previaDaMedia({ matriculaId: 1, avaliacoes: avs, notasPorAvaliacao: base, atualId: 11, digitado: "abc", maximo: 10, p })).toBe(8);
    expect(previaDaMedia({ matriculaId: 2, avaliacoes: avs, notasPorAvaliacao: base, atualId: 11, digitado: "", maximo: 10, p })).toBeNull();
  });
});

describe("período", () => {
  const e: Esquema = { id: 1, periodos: [{ id: 1, nome: "1º Bim", inicio: "2026-02-01", fim: "2026-04-30", situacao: "Fechado" }, { id: 2, nome: "2º Bim", inicio: "2026-05-01", fim: "2026-07-10", situacao: "Aberto" }] };
  it("escolhe o que contém hoje, senão o primeiro aberto", () => {
    expect(periodoAtual(e, "2026-03-10")?.id).toBe(1);
    expect(periodoAtual(e, "2026-12-01")?.id).toBe(2);
  });
  it("esquema: série > segmento > geral", () => {
    const es: Esquema[] = [{ id: 1 }, { id: 2, segmentoId: 5 }, { id: 3, serieId: 9 }];
    expect(esquemaDaTurma(es, { serieId: 9, segmentoId: 5 })?.id).toBe(3);
    expect(esquemaDaTurma(es, { serieId: 8, segmentoId: 5 })?.id).toBe(2);
    expect(esquemaDaTurma(es, { serieId: 8, segmentoId: 6 })?.id).toBe(1);
    expect(esquemaDaTurma([{ id: 2, segmentoId: 5 }], { serieId: 8, segmentoId: 6 })).toBeNull();
  });
  it("período fechado explica o motivo e quem reabre", () => expect(motivoDePeriodoFechado("1º Bim")).toMatch(/fechado.*reabertura à Direção/));
});

describe("dataExtensa", () => {
  it("formata a data ISO e devolve vazio sem data", () => {
    expect(dataExtensa("2026-12-04")).toMatch(/4 de dezembro/);
    expect(dataExtensa(undefined)).toBe("");
  });
});
