import { describe, expect, it } from "vitest";
import { arredondar, frequencia, lerNota, mediaFinal, mediaPeriodo, resultado, resultadoParcial, type NotaCalculo, type Parametros } from "./media";

// Mesmos casos de Aulora.Tests.Unit/CalculadoraMediaTests.cs.
const P = (o: Partial<Parametros> = {}): Parametros => ({ regra: "Aritmetica", recuperacao: "Nenhuma", notaMinima: 6, frequenciaMinima: 75, casas: 1, ...o });
const N = (valor: number, peso = 1, recuperacao = false): NotaCalculo => ({ valor, peso, recuperacao });

describe("mediaPeriodo (espelho do backend)", () => {
  it("sem notas ou só recuperação: sem média", () => {
    expect(mediaPeriodo([], P())).toBeNull();
    expect(mediaPeriodo([N(9, 1, true)], P({ recuperacao: "SubstituiSeMaior" }))).toBeNull();
  });
  it("aritmética ignora o peso", () => expect(mediaPeriodo([N(4, 10), N(8, 1)], P())).toBe(6));
  it("ponderada", () => {
    expect(mediaPeriodo([N(6, 2), N(8, 3)], P({ regra: "Ponderada" }))).toBe(7.2);
    expect(mediaPeriodo([N(6, 0), N(8, 0)], P({ regra: "Ponderada" }))).toBeNull();
    expect(mediaPeriodo([N(2, 0), N(8, 1)], P({ regra: "Ponderada" }))).toBe(8);
  });
  it("soma de pontos ignora o peso", () => expect(mediaPeriodo([N(6, 99), N(9, 0)], P({ regra: "SomaPontos" }))).toBe(15));
  it("zero é nota", () => expect(mediaPeriodo([N(0), N(10)], P())).toBe(5));
  it.each([[6.25, 1, 6.3], [6.35, 1, 6.4], [6.24, 1, 6.2], [6.5, 0, 7], [5.5, 0, 6], [6.125, 2, 6.13]])("arredonda %s (%s casas) → %s", (v, c, e) => expect(arredondar(v, c)).toBe(e));
  it("arredonda ao fim", () => {
    expect(mediaPeriodo([N(6), N(6.5)], P())).toBe(6.3);
    expect(mediaPeriodo([N(6), N(7), N(7)], P())).toBe(6.7);
  });
  it("recuperação", () => {
    expect(mediaPeriodo([N(4), N(10, 1, true)], P())).toBe(4);
    expect(mediaPeriodo([N(4), N(7, 1, true)], P({ recuperacao: "SubstituiSeMaior" }))).toBe(7);
    expect(mediaPeriodo([N(8), N(3, 1, true)], P({ recuperacao: "SubstituiSeMaior" }))).toBe(8);
    expect(mediaPeriodo([N(4), N(8, 1, true)], P({ recuperacao: "MediaComRecuperacao" }))).toBe(6);
    expect(mediaPeriodo([N(8), N(2, 1, true)], P({ recuperacao: "MediaComRecuperacao" }))).toBe(8);
    expect(mediaPeriodo([N(4), N(5, 1, true), N(9, 1, true)], P({ recuperacao: "SubstituiSeMaior" }))).toBe(9);
    expect(mediaPeriodo([N(4), N(6), N(10, 1, true)], P())).toBe(5);
  });
});

describe("parcial, frequência, final e resultado", () => {
  it("resultado parcial", () => {
    expect(resultadoParcial(null, P())).toBe("SemNotas");
    expect(resultadoParcial(6, P())).toBe("AcimaDaMinima");
    expect(resultadoParcial(5.9, P())).toBe("AbaixoDaMinima");
  });
  it.each([[100, 25, 75], [100, 0, 100], [3, 1, 66.7], [8, 1, 87.5], [1, 1, 0]])("frequência %s aulas, %s faltas → %s", (a, f, e) => expect(frequencia(a, f, 1)).toBe(e));
  it("frequência sem aulas é nula; faltas fora do intervalo é erro", () => {
    expect(frequencia(0, 0, 1)).toBeNull();
    expect(() => frequencia(10, 11, 1)).toThrow();
    expect(() => frequencia(10, -1, 1)).toThrow();
    expect(() => frequencia(-1, 0, 1)).toThrow();
  });
  it("média final", () => {
    expect(mediaFinal([], P())).toBeNull();
    expect(mediaFinal([{ media: 7, peso: 1 }, { media: null, peso: 1 }], P())).toBeNull();
    expect(mediaFinal([{ media: 4, peso: 10 }, { media: 8, peso: 1 }], P())).toBe(6);
    expect(mediaFinal([{ media: 6, peso: 2 }, { media: 8, peso: 3 }], P({ regra: "Ponderada" }))).toBe(7.2);
    expect(mediaFinal([{ media: 6, peso: 0 }, { media: 8, peso: 0 }], P({ regra: "Ponderada" }))).toBeNull();
    expect(mediaFinal([{ media: 25, peso: 1 }, { media: 35, peso: 1 }], P({ regra: "SomaPontos", notaMinima: 60 }))).toBe(60);
  });
  it("resultado", () => {
    expect(resultado(null, 100, P())).toBe("EmAndamento");
    expect(resultado(6, 75, P())).toBe("Aprovado");
    expect(resultado(5.9, 100, P())).toBe("Reprovado");
    expect(resultado(9, 74.9, P())).toBe("ReprovadoPorFrequencia");
    expect(resultado(9, null, P())).toBe("Aprovado");
  });
});

describe("lerNota (validação de UX)", () => {
  it("aceita vírgula e ponto; vazio apaga", () => {
    expect(lerNota("7,5", 10)).toBe(7.5);
    expect(lerNota("7.5", 10)).toBe(7.5);
    expect(lerNota("  ", 10)).toBeNull();
    expect(lerNota("10", 10)).toBe(10);
  });
  it("bloqueia o inválido", () => {
    for (const t of ["10,1", "-1", "abc", "7,555", "1e1", "7,,5"]) expect(lerNota(t, 10)).toBeUndefined();
  });
});
