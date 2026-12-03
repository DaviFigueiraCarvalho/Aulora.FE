import { describe, expect, it } from "vitest";
import { fetchDeLista } from "./fetchDeLista";

describe("fetchDeLista", () => {
  const nomes = Array.from({ length: 25 }, (_, i) => `Item ${i + 1}`);
  const f = fetchDeLista(nomes);

  it("pagina de 10 em 10", async () => {
    expect((await f(1, "")).length).toBe(10);
    expect((await f(3, "")).length).toBe(5);
    expect((await f(4, "")).length).toBe(0);
  });

  it("filtra sem diferenciar maiúsculas e mantém o id original", async () => {
    const r = await f(1, "item 2");
    expect(r.map((o) => o.name)).toEqual(["Item 2", "Item 20", "Item 21", "Item 22", "Item 23", "Item 24", "Item 25"]);
    expect(r[0]!.id).toBe(1);
  });

  it("7° (grau) e 7º (ordinal) achem 7º A; busca ignora acento", async () => {
    const g = fetchDeLista(["7º A", "7º B", "Ciências"]);
    expect((await g(1, "7° ")).map((o) => o.name)).toEqual(["7º A", "7º B"]);
    expect((await g(1, "ciencias")).length).toBe(1);
  });
});
