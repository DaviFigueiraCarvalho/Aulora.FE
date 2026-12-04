import { describe, expect, it } from "vitest";
import { avaliarPar, avisoDaAssinatura, centavosDe, defDoc, funcoesCriaveis, itensAlterados, montarEmissao, nomeArquivoDoc, podeGerirUsuario, resumirImportacao, tipoDoCampo, validarCampo, validarUsuario } from "./regras";

const f = (...fs: string[]) => fs.map((funcao) => ({ funcao }));

describe("emissão de documentos", () => {
  it("cada tipo pede só o que usa e diz o que falta", () => {
    expect(defDoc("Diario").campos).toEqual(["turma", "disciplina", "periodo"]);
    const r = montarEmissao("Boletim", { aluno: 7, turma: 99 });
    expect(r.faltando).toEqual(["Escolha o ano letivo."]);
    expect(r.corpo).toMatchObject({ tipo: "Boletim", alunoId: 7, anoLetivoId: null, turmaId: null }); // turma não vai num boletim
  });
  it("pedido completo não tem pendência", () => {
    const r = montarEmissao("Diario", { turma: 1, disciplina: 2, periodo: 3, aluno: 9 });
    expect(r.faltando).toEqual([]);
    expect(r.corpo).toMatchObject({ turmaId: 1, disciplinaId: 2, periodoId: 3, alunoId: null });
  });
  it("nome de arquivo sem acento nem símbolo", () => {
    expect(nomeArquivoDoc("Boletim escolar — João (2026)", 5)).toBe("boletim-escolar-joao-2026-5.pdf");
  });
});

describe("usuários: desativar, camadas e validação", () => {
  it("direção cria camadas abaixo; coordenação e secretaria não criam", () => {
    expect(funcoesCriaveis(f("Diretor"))).toEqual(["Professor", "Secretaria", "Coordenador"]);
    expect(funcoesCriaveis(f("Coordenador"))).toEqual(["Professor", "Secretaria"]);
    expect(funcoesCriaveis(f("Secretaria"))).toEqual([]);
  });
  it("direção/TI não gerem a própria camada", () => {
    expect(podeGerirUsuario(f("Diretor"), { funcoes: f("Coordenador") as never })).toBe(true);
    expect(podeGerirUsuario(f("TI"), { funcoes: f("Diretor") as never })).toBe(false);
  });
  it("criar exige nome, usuário, senha longa e escopo", () => {
    const e = validarUsuario({ nome: "", username: "", senha: "curta", senhaMinima: 10, email: "x", escopoId: null, funcao: "Professor" }, true);
    expect(Object.keys(e).sort()).toEqual(["email", "escopoId", "nome", "password", "username"]);
    expect(validarUsuario({ nome: "Ana", senhaMinima: 10, email: "", escopoId: null, funcao: "Secretaria" }, false)).toEqual({});
  });
});

describe("assinatura", () => {
  it("somente leitura vence qualquer situação", () => {
    expect(avisoDaAssinatura({ situacao: "EmAtraso", somenteLeitura: true }).tom).toBe("erro");
  });
  it("atraso avisa a data informada pelo servidor", () => {
    const a = avisoDaAssinatura({ situacao: "EmAtraso", somenteLeitura: false, somenteLeituraAPartirDe: "2026-12-20T00:00:00Z" });
    expect(a.tom).toBe("aviso"); expect(a.texto).toContain("20/12/2026");
    expect(avisoDaAssinatura({ situacao: "Ativa", somenteLeitura: false }).tom).toBe("ok");
  });
});

describe("configurações dirigidas por dados", () => {
  const cfg = [
    { chave: "notas.maxima", tipo: "Inteiro", valor: 10, min: 1, max: 1000, editavel: true },
    { chave: "tema.cor_principal", tipo: "Cor", valor: "#087F83", editavel: true },
    { chave: "cobranca.carencia_dias", tipo: "Inteiro", valor: 15, min: 0, max: 60, editavel: false },
    { chave: "novo.tipo", tipo: "Lista", valor: "a", editavel: true },
  ];
  it("tipo desconhecido vira texto; validação por tipo", () => {
    expect(tipoDoCampo(cfg[3]!)).toBe("texto");
    expect(validarCampo(cfg[0]!, "2000")).toMatch(/entre/);
    expect(validarCampo(cfg[0]!, "10")).toBeNull();
    expect(validarCampo(cfg[1]!, "087F83")).toMatch(/#RRGGBB/);
  });
  it("só envia o que mudou e é editável", () => {
    const r = itensAlterados(cfg, { "notas.maxima": "100", "tema.cor_principal": "#087F83", "cobranca.carencia_dias": "1" });
    expect(r).toEqual([{ chave: "notas.maxima", valor: 100 }]);
  });
});

describe("importação com erro parcial", () => {
  it("simulação com erros ainda permite confirmar as linhas boas, avisando", () => {
    const r = resumirImportacao({ tipo: "Alunos", simulado: true, total: 10, criados: 8, atualizados: 0, ignorados: 0, erros: [{ linha: 3, mensagem: "data inválida" }, { linha: 7, mensagem: "nome vazio" }] });
    expect(r.tom).toBe("aviso"); expect(r.podeConfirmar).toBe(true); expect(r.detalhe).toContain("só as linhas corretas");
  });
  it("tudo com erro não oferece confirmar; gravado não oferece de novo", () => {
    expect(resumirImportacao({ tipo: "Alunos", simulado: true, total: 2, criados: 0, atualizados: 0, ignorados: 0, erros: [{ linha: 2, mensagem: "x" }] }).podeConfirmar).toBe(false);
    expect(resumirImportacao({ tipo: "Alunos", simulado: false, total: 2, criados: 2, atualizados: 0, ignorados: 0, erros: [] })).toMatchObject({ tom: "ok", podeConfirmar: false });
  });
});

describe("valores", () => {
  it("converte reais em centavos", () => {
    expect(centavosDe("R$ 1.250,50")).toBe(125050);
    expect(centavosDe("300")).toBe(30000);
    expect(centavosDe("0")).toBeNull();
    expect(centavosDe("abc")).toBeNull();
  });
});

describe("prévia de tema", () => {
  it("avalia o par com o mínimo do servidor e ignora hex incompleto", () => {
    expect(avaliarPar("#087F83", "#FFFFFF")?.ok).toBe(true);
    expect(avaliarPar("#087F83", "#0A8A8E")?.ok).toBe(false);
    expect(avaliarPar("#087F8", "#FFFFFF")).toBeNull();
  });
});
