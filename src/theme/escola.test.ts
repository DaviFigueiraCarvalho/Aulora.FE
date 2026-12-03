import { describe, expect, it } from "vitest";
import { resolverEsquema, resolverMarca } from "./escola";

const amb = { principal: "#087F83", destaque: "#FFFFFF" };
describe("tema da escola", () => {
  it("par válido da escola substitui o do ambiente", () => {
    const m = { principal: "#223344", destaque: "#E9A23B" };
    expect(resolverMarca({ marca: m }, amb)).toEqual(m);
  });
  it("sem escola ou com par inválido, vale o ambiente (e avisa)", () => {
    const logs: string[] = [];
    expect(resolverMarca(null, amb)).toEqual(amb);
    expect(resolverMarca({ marca: { principal: "azul", destaque: "#fff" } }, amb, (l) => logs.push(l))).toEqual(amb);
    expect(logs).toHaveLength(1);
  });
  it("preferência claro/escuro/sistema", () => {
    expect(resolverEsquema("sistema", "dark")).toBe("dark");
    expect(resolverEsquema("sistema", null)).toBe("light");
    expect(resolverEsquema("claro", "dark")).toBe("light");
    expect(resolverEsquema("escuro", "light")).toBe("dark");
  });
});
