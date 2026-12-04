import { describe, expect, it } from "vitest";
import { ErroApi } from "@/api/client";
import { cpfConfere, dataBrParaIso, distribuirErro, efeitoDoEsquema, mascaraCpf, mascaraData, nomeDaTurma, podeGerirSecretaria, podeLiberar, rotulosDoTexto, validarPeriodos } from "./regras";

const f = (funcao: string) => [{ funcao, escopo: "Escola", escopoId: null }] as never;

describe("datas e CPF", () => {
  it("converte e recusa datas impossíveis", () => {
    expect(dataBrParaIso("29/02/2024")).toBe("2024-02-29");
    expect(dataBrParaIso("30/02/2024")).toBeNull();
    expect(mascaraData("01011990")).toBe("01/01/1990");
  });
  it("máscara e dígitos verificadores", () => {
    expect(mascaraCpf("52998224725")).toBe("529.982.247-25");
    expect(cpfConfere("529.982.247-25")).toBe(true);
    expect(cpfConfere("529.982.247-24")).toBe(false);
    expect(cpfConfere("111.111.111-11")).toBe(false);
  });
});

describe("turma e calendário", () => {
  it("pré-visualiza o nome", () => {
    expect(nomeDaTurma("6º ano", "A")).toBe("6º ano A");
    expect(nomeDaTurma("6º ano", "A", "Turma Ouro")).toBe("Turma Ouro");
    expect(rotulosDoTexto("A, B; A\nC")).toEqual(["A", "B", "C"]);
  });
  it("valida períodos", () => {
    const p = (nome: string, inicio: string, fim: string, peso = 1) => ({ nome, inicio, fim, peso });
    expect(validarPeriodos([p("1º", "2026-02-01", "2026-04-30"), p("2º", "2026-05-01", "2026-07-01")])).toEqual({});
    expect(validarPeriodos([p("1º", "2026-02-01", "2026-04-30"), p("2º", "2026-04-30", "2026-07-01")])[1]).toMatch(/sobrep/);
    expect(validarPeriodos([p("", "2026-02-01", "2026-04-30")])[0]).toMatch(/nome/);
    expect(validarPeriodos([p("x", "2026-05-01", "2026-04-30")])[0]).toMatch(/depois/);
    expect(validarPeriodos([p("x", "2026-01-01", "2026-04-30", 0)])[0]).toMatch(/peso/);
  });
  it("resume o efeito", () => {
    const t = efeitoDoEsquema({ periodos: [{ nome: "a", inicio: "", fim: "", peso: 1 }, { nome: "b", inicio: "", fim: "", peso: 2 }], regra: "Ponderada", recuperacao: "Nenhuma", notaMinima: 6 });
    expect(t).toContain("2 períodos");
    expect(t).toContain("pesos 1 + 2");
    expect(t).toContain("média mínima 6");
  });
});

describe("erros 409/422", () => {
  it("usa o campo que o servidor apontou", () => {
    expect(distribuirErro(new ErroApi(422, "inválido", undefined, undefined, { Nome: ["Informe o nome."] })).campos.nome).toBe("Informe o nome.");
  });
  it("reconhece o campo pela mensagem; senão vai para a ação", () => {
    const e = new ErroApi(409, "Já existe uma turma com esse rótulo nesta série.");
    expect(distribuirErro(e, { rotulo: /rótulo/i }).campos.rotulo).toMatch(/rótulo/);
    expect(distribuirErro(e).geral).toMatch(/turma/);
  });
  it("guarda o código (vaga/débito)", () => {
    expect(distribuirErro(new ErroApi(409, "Turma sem vagas.", "turma-lotada")).codigo).toBe("turma-lotada");
  });
});

describe("permissão", () => {
  it("secretaria gere; professor não; só direção/TI libera", () => {
    expect(podeGerirSecretaria(f("Secretaria"))).toBe(true);
    expect(podeGerirSecretaria(f("Professor"))).toBe(false);
    expect(podeGerirSecretaria(f("Coordenador"))).toBe(false);
    expect(podeLiberar(f("Secretaria"))).toBe(false);
    expect(podeLiberar(f("Diretor"))).toBe(true);
  });
});
