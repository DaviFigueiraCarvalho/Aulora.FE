import { describe, expect, it } from "vitest";
import { contraste } from "../theme/contraste";
import { MARCAS_EXEMPLO } from "../theme/marcasExemplo";
import { ALVO_MIN, criarTokens, type Esquema } from "../theme/tokens";
import { coresDoBotao } from "./cores";
import { paresDosComponentes } from "./paresDeCor";

const MARCAS = MARCAS_EXEMPLO;
const ESQUEMAS: Esquema[] = ["light", "dark"];

describe("contraste dos componentes (WCAG AA) em todos os pares de marca e nos dois esquemas", () => {
  for (const [nomeMarca, marca] of Object.entries(MARCAS)) {
    for (const esquema of ESQUEMAS) {
      it(`${nomeMarca} · ${esquema}`, () => {
        const t = criarTokens(marca, esquema);
        for (const p of paresDosComponentes(t)) {
          expect(contraste(p.texto, p.fundo), `${p.nome} (${p.texto} sobre ${p.fundo})`).toBeGreaterThanOrEqual(p.minimo);
        }
      });
    }
  }
});

describe("botão", () => {
  const t = criarTokens(MARCAS["vinho/âmbar"]!, "light");
  it("desabilitado ignora variante e hover", () => {
    const a = coresDoBotao(t, "primario", { desabilitado: true, hovered: true });
    const b = coresDoBotao(t, "destrutivo", { desabilitado: true });
    expect(a).toEqual(b);
  });
  it("pressed e hover mudam o fundo do primário", () => {
    const base = coresDoBotao(t, "primario", {}).fundo;
    expect(coresDoBotao(t, "primario", { hovered: true }).fundo).not.toBe(base);
    expect(coresDoBotao(t, "primario", { pressed: true }).fundo).not.toBe(base);
  });
  it("alvo de toque mínimo é 44", () => expect(ALVO_MIN).toBe(44));
});
