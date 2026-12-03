import { describe, expect, it } from "vitest";
import { formatarNota, frequencia, lerFalta, lerNota, limiteFaltas, media, mediaFinal } from "./calculo";

describe("cálculo do protótipo", () => {
  it("média ignora vazios e arredonda em 1 casa", () => {
    expect(media([null, null])).toBeNull();
    expect(media([7, null, 5])).toBe(6);
    expect(media([6, 6, 7])).toBe(6.3);
  });
  it("média direta prevalece; sem ela, calcula das atividades", () => {
    expect(mediaFinal([7, 5], 9)).toBe(9);
    expect(mediaFinal([7, 5], null)).toBe(6);
    expect(mediaFinal([null], null)).toBeNull();
  });
  it("frequência e limite de faltas (75%)", () => {
    expect(limiteFaltas(40)).toBe(10);
    expect(frequencia(10, 40)).toBe(75);
    expect(frequencia(11, 40)).toBe(72.5);
  });
  it("leitura de nota", () => {
    expect(lerNota("7,5")).toBe(7.5);
    expect(lerNota("10")).toBe(10);
    expect(lerNota("")).toBeNull();
    expect(lerNota("10,5")).toBeUndefined();
    expect(lerNota("abc")).toBeUndefined();
    expect(lerNota("-1")).toBeUndefined();
    expect(formatarNota(7.5)).toBe("7,5");
  });
  it("leitura de faltas", () => {
    expect(lerFalta("3", 40)).toBe(3);
    expect(lerFalta("41", 40)).toBeUndefined();
    expect(lerFalta("x", 40)).toBeUndefined();
  });
});
