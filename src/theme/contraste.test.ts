import { describe, expect, it } from "vitest";
import { contraste, corSobre, garantirContraste, hexValido } from "./contraste";

describe("contraste", () => {
  it("valores de referência WCAG", () => {
    expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 1);
    expect(contraste("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
  });
  it("hex válido", () => {
    expect(hexValido("#087F83")).toBe(true);
    expect(hexValido("087F83")).toBe(false);
    expect(hexValido(undefined)).toBe(false);
  });
  it("ajusta tom até atingir o mínimo", () => {
    const r = garantirContraste("#9ad0d2", "#ffffff", 4.5);
    expect(r.ajustada).toBe(true);
    expect(contraste(r.cor, "#ffffff")).toBeGreaterThanOrEqual(4.5);
  });
  it("não mexe quando já passa", () => {
    expect(garantirContraste("#000000", "#ffffff", 4.5).ajustada).toBe(false);
  });
  it("corSobre sempre ≥ 4,5 para tons médios", () => {
    for (const c of ["#087F83", "#ffffff", "#e9a23b", "#222222", "#7a7a7a"])
      expect(contraste(corSobre(c), c)).toBeGreaterThanOrEqual(4.5);
  });
});
