import { describe, expect, it, vi } from "vitest";
import { fetchDaApi, montarUrl } from "./fetchDaApi";
import { comOffline, normalizar, type CacheStore } from "./selectOffline";
import type { SmartSelectOption } from "./fetchDeLista";

describe("fetchDaApi", () => {
  it("monta page/pageSize/q e ignora vazios", () => {
    expect(montarUrl("/api/v1/alunos", { page: 2, pageSize: 10, q: "", ativo: true, x: undefined })).toBe(
      "/api/v1/alunos?page=2&pageSize=10&ativo=true",
    );
  });

  it("aceita { items } ou array e mapeia; chaves configuráveis (estilo ICR)", async () => {
    const get = vi.fn().mockResolvedValue({ items: [{ id: 1, nome: "Ana" }] });
    const r = await fetchDaApi({
      caminho: "/api/federations", get, mapear: (x: { id: number; nome: string }) => ({ id: x.id, name: x.nome }),
      chaves: { pagina: "pageNumber", tamanho: "pageQuantity", busca: "querySearch" },
    })(3, " ana ");
    expect(r).toEqual([{ id: 1, name: "Ana" }]);
    expect(get).toHaveBeenCalledWith("/api/federations?pageNumber=3&pageQuantity=10&querySearch=ana");
    const arr = vi.fn().mockResolvedValue([{ id: "a", nome: "B" }]);
    expect(await fetchDaApi({ caminho: "/x", get: arr, mapear: (x: { id: string; nome: string }) => ({ id: x.id, name: x.nome }) })(1, "")).toHaveLength(1);
  });
});

function storeFalsa(): CacheStore & { dados: Map<string, SmartSelectOption[]> } {
  const dados = new Map<string, SmartSelectOption[]>();
  return {
    dados,
    async gravar(c, itens) {
      const atual = dados.get(c) ?? [];
      dados.set(c, [...atual.filter((a) => !itens.some((i) => i.id === a.id)), ...itens]);
    },
    async buscar(c, page, q, size) {
      const todos = (dados.get(c) ?? []).filter((o) => normalizar(o.name).includes(normalizar(q)));
      return todos.slice((page - 1) * size, page * size);
    },
  };
}

describe("comOffline", () => {
  it("normaliza acento e caixa", () => expect(normalizar("  João  ÁLVARO ")).toBe("joao alvaro"));

  it("online devolve e guarda; offline responde do cache com busca sem acento", async () => {
    const store = storeFalsa();
    let rede = true;
    const online = async () => {
      if (!rede) throw new Error("sem rede");
      return [{ id: 1, name: "João Pedro" }, { id: 2, name: "Maria" }];
    };
    const f = comOffline("alunos", online, store);
    expect(await f(1, "")).toHaveLength(2);
    await Promise.resolve(); // deixa a gravação (sem await) terminar
    rede = false;
    expect(await f(1, "joao")).toEqual([{ id: 1, name: "João Pedro" }]);
  });

  it("sem rede e sem cache: repassa o erro para a UI", async () => {
    const f = comOffline("turmas", async () => { throw new Error("sem rede"); }, storeFalsa());
    await expect(f(1, "")).rejects.toThrow("sem rede");
    await expect(f(1, "m")).rejects.toThrow("sem rede"); // com texto de busca também (bug: devolvia vazio)
  });

  it("com cache guardado, busca sem resultado devolve vazio (não erro)", async () => {
    const store = storeFalsa();
    await store.gravar("alunos", [{ id: 1, name: "Maria" }]);
    const f = comOffline("alunos", async () => { throw new Error("sem rede"); }, store);
    expect(await f(1, "zzz")).toEqual([]);
  });

  it("falha do cache não quebra a busca online", async () => {
    const quebrada: CacheStore = { gravar: async () => { throw new Error("disco cheio"); }, buscar: async () => [] };
    expect(await comOffline("x", async () => [{ id: 1, name: "A" }], quebrada)(1, "")).toHaveLength(1);
  });
});
