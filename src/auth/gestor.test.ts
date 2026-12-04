import { describe, expect, it, vi } from "vitest";
import { ErroApi, ligarSessao, requisitar } from "@/api/client";
import type { LoginResponse, UsuarioAtual } from "@/api/auth";
import { criarGestor, type DepsSessao } from "./gestor";

const usuario: UsuarioAtual = { userId: 1, username: "ana", nome: "Ana", escolaId: 1, escolaNome: "Escola", camada: 1, funcoes: [{ funcao: "Professor", escopo: "Turma", escopoId: 2 }], trocarSenha: false, doisFatoresAtivo: false };
const resp = (t: string, r: string | null = "novo-refresh"): LoginResponse => ({ accessToken: t, refreshToken: r } as LoginResponse);

function deps(extra: Partial<DepsSessao> = {}, web = false) {
  let guardado: string | null = "refresh-antigo";
  const d: DepsSessao = {
    web,
    lerRefresh: async () => guardado,
    gravarRefresh: async (t) => { guardado = t; },
    login: vi.fn(async () => resp("a1")),
    refresh: vi.fn(async () => resp("a2")),
    logout: vi.fn(async () => {}),
    logoutAll: vi.fn(async () => {}),
    usuarioAtual: vi.fn(async () => usuario),
    ...extra,
  };
  return { d, guardado: () => guardado };
}

describe("restauração de sessão", () => {
  it("restaura em silêncio com o refresh guardado e rotaciona o token", async () => {
    const { d, guardado } = deps();
    const g = criarGestor(d);
    await g.restaurar();
    expect(d.refresh).toHaveBeenCalledWith("refresh-antigo", false);
    expect(g.token()).toBe("a2");
    expect(guardado()).toBe("novo-refresh");
    expect(g.estado().tipo).toBe("autenticada");
  });
  it("sem refresh guardado (app) vai ao login sem chamar o servidor", async () => {
    const { d } = deps({ lerRefresh: async () => null });
    const g = criarGestor(d);
    await g.restaurar();
    expect(d.refresh).not.toHaveBeenCalled();
    expect(g.estado().tipo).toBe("anonima");
  });
  it("servidor recusa (revogada/desativado): apaga o refresh e cai no login", async () => {
    const { d, guardado } = deps({ refresh: async () => { throw new ErroApi(401, "x"); } });
    const g = criarGestor(d);
    await g.restaurar();
    expect(g.estado().tipo).toBe("anonima");
    expect(guardado()).toBeNull();
  });
  it("sem rede: mantém o refresh e mostra indisponível (não desloga)", async () => {
    const { d, guardado } = deps({ refresh: async () => { throw new ErroApi(0, "rede"); } });
    const g = criarGestor(d);
    await g.restaurar();
    expect(g.estado().tipo).toBe("indisponivel");
    expect(guardado()).toBe("refresh-antigo");
  });
  it("web: o JS não lê nem guarda refresh token (só o cookie)", async () => {
    const { d, guardado } = deps({}, true);
    const g = criarGestor(d);
    await g.restaurar();
    expect(d.refresh).toHaveBeenCalledWith(null, true);
    expect(guardado()).toBe("refresh-antigo"); // intocado
  });
  it("refresh concorrente é um só", async () => {
    const { d } = deps();
    const g = criarGestor(d);
    await Promise.all([g.renovar(), g.renovar(), g.renovar()]);
    expect(d.refresh).toHaveBeenCalledTimes(1);
  });
});

describe("cliente HTTP: 401", () => {
  const json = (status: number, corpo: unknown = {}) => new Response(JSON.stringify(corpo), { status });
  it("renova uma vez e repete a requisição", async () => {
    const { d } = deps();
    const g = criarGestor(d);
    await g.restaurar();
    ligarSessao({ token: g.token, renovar: g.renovar, encerrada: g.encerrada });
    const f = vi.fn()
      .mockResolvedValueOnce(json(401))
      .mockResolvedValueOnce(json(200, { ok: 1 }));
    vi.stubGlobal("fetch", f);
    await expect(requisitar("GET", "/x")).resolves.toEqual({ ok: 1 });
    expect(f).toHaveBeenCalledTimes(2);
    expect((f.mock.calls[1]![1] as RequestInit).headers).toMatchObject({ Authorization: "Bearer a2" });
  });
  it("401 depois do refresh falho encerra a sessão com mensagem", async () => {
    const { d } = deps();
    const g = criarGestor(d);
    await g.restaurar();
    d.refresh = vi.fn(async () => { throw new ErroApi(401, "x"); });
    ligarSessao({ token: g.token, renovar: g.renovar, encerrada: g.encerrada });
    vi.stubGlobal("fetch", vi.fn(async () => json(401)));
    await expect(requisitar("GET", "/x")).rejects.toMatchObject({ status: 401 });
    await vi.waitFor(() => expect(g.estado()).toMatchObject({ tipo: "anonima", aviso: expect.stringContaining("sessão") }));
  });
  it("429 traz a espera e o login não tenta renovar", async () => {
    ligarSessao({ token: () => null, renovar: async () => { throw new Error("não devia"); }, encerrada: () => {} });
    vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status: 429, headers: { "Retry-After": "45" } })));
    await expect(requisitar("POST", "/login", { auth: false })).rejects.toMatchObject({ status: 429, esperaSegundos: 45 });
  });
});
