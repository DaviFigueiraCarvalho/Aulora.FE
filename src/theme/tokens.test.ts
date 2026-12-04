import { describe, expect, it } from "vitest";
import { contraste } from "./contraste";
import { MARCAS_EXEMPLO } from "./marcasExemplo";
import { criarTokens, MARCA_PADRAO, marcaDoAmbiente } from "./tokens";

describe("tokens bicolor", () => {
  for (const esquema of ["light", "dark"] as const) {
    it(`AA no par padrão (${esquema})`, () => {
      const t = criarTokens(MARCA_PADRAO, esquema);
      expect(contraste(t.texto, t.superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.texto, t.fundo)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.textoSuave, t.superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.sobrePrincipal, t.principal)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.sobreDestaque, t.destaque)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.destaqueTraco, t.superficie)).toBeGreaterThanOrEqual(3);
      expect(contraste(t.principal, t.superficie)).toBeGreaterThanOrEqual(3);
      for (const c of [t.erro, t.sucesso, t.aviso]) expect(contraste(c, t.superficie)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.erro, t.erroSuave)).toBeGreaterThanOrEqual(4.5);
      expect(contraste(t.aviso, t.avisoSuave)).toBeGreaterThanOrEqual(4.5);
    });
  }
  it("outro par também passa e ajustes são avisados", () => {
    const logs: string[] = [];
    const t = criarTokens({ principal: "#9ad0d2", destaque: "#e9a23b" }, "light", (m) => logs.push(m));
    expect(contraste(t.principal, t.superficie)).toBeGreaterThanOrEqual(4.5);
    expect(logs.length).toBeGreaterThan(0);
  });
  it("ambiente inválido: falha em dev, cai no padrão em produção", () => {
    expect(() => marcaDoAmbiente("x", "#fff", true)).toThrow();
    expect(marcaDoAmbiente("x", undefined, false)).toEqual(MARCA_PADRAO);
  });
});

describe("bicolor: todos os pares de exemplo em claro e escuro", () => {
  for (const [nome, marca] of Object.entries(MARCAS_EXEMPLO)) {
    for (const esquema of ["light", "dark"] as const) {
      it(`AA em ${nome} (${esquema})`, () => {
        const t = criarTokens(marca, esquema, () => {});
        expect(contraste(t.texto, t.superficie)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(t.sobrePrincipal, t.principal)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(t.sobreDestaque, t.destaque)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(t.principalTexto, t.superficie)).toBeGreaterThanOrEqual(4.5);
        expect(contraste(t.destaqueTraco, t.superficie)).toBeGreaterThanOrEqual(3);
        expect(contraste(t.principal, t.superficie)).toBeGreaterThanOrEqual(3);
      });
    }
  }
  it("par de baixo contraste é ajustado e avisado", () => {
    const logs: string[] = [];
    criarTokens(MARCAS_EXEMPLO["amarelo-claro/preto (extremo)"]!, "light", (m) => logs.push(m));
    expect(logs.length).toBeGreaterThan(0);
  });
});
