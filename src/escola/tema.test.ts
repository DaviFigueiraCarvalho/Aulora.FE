import { describe, expect, it } from "vitest";
import { resolverMarca } from "@/theme/escola";
import { MARCA_PADRAO } from "@/theme/tokens";
import { temaDaEscola } from "./tema";

describe("tema público antes do login", () => {
  it("Personalizado: o par da escola substitui o do ambiente", () => {
    const e = temaDaEscola({ nome: "Escola Sol", personalizado: true, corPrincipal: "#123456", corDestaque: "#ffcc00", logoUrl: "https://x/logo.png" });
    expect(e.nome).toBe("Escola Sol");
    expect(resolverMarca(e, MARCA_PADRAO)).toEqual({ principal: "#123456", destaque: "#ffcc00" });
  });
  it("Padrão: mantém o par do ambiente, mas aplica nome", () => {
    const e = temaDaEscola({ nome: "Escola Sol", personalizado: false, corPrincipal: "#123456", corDestaque: "#ffcc00" });
    expect(e.marca).toBeUndefined();
    expect(resolverMarca(e, MARCA_PADRAO)).toEqual(MARCA_PADRAO);
  });
  it("par inválido da API é ignorado", () => {
    const e = temaDaEscola({ nome: "X", personalizado: true, corPrincipal: "azul", corDestaque: "#fff000" });
    expect(resolverMarca(e, MARCA_PADRAO)).toEqual(MARCA_PADRAO);
  });
});
