// Fixtures de teste: interceptam a API (http://localhost:5000) no navegador. Só existem em e2e/, nunca no app.
import type { Page, Route } from "@playwright/test";

export type Funcao = "Professor" | "Secretaria" | "Coordenador" | "Diretor";
const cors = (r: Route) => ({ "access-control-allow-origin": r.request().headers().origin ?? "http://localhost:4173", "access-control-allow-credentials": "true" });
const json = (r: Route, corpo: unknown, status = 200) =>
  r.fulfill({ status, contentType: status >= 400 ? "application/problem+json" : "application/json", body: JSON.stringify(corpo), headers: cors(r) });
const pag = (items: unknown[]) => ({ items, page: 1, pageSize: 100, total: items.length });

export const vazio = (r: Route) => r.fulfill({ status: 200, contentType: "application/json", body: "[]", headers: cors(r) });
export const hojeIso = () => new Date().toLocaleDateString("sv-SE");
export const usuario = (funcao: Funcao) => ({
  userId: 1, username: "teste", nome: "Maria Teste", escolaId: 1, escolaNome: "Escola Teste", camada: funcao === "Professor" ? 1 : 3,
  funcoes: [{ funcao, escopo: "Escola", escopoId: 1 }], trocarSenha: false, doisFatoresAtivo: false,
});

const resposta = (f: Funcao) => ({ ...usuario(f), accessToken: "t", tokenType: "Bearer", expiresAtUtc: new Date(Date.now() + 36e5).toISOString(), refreshToken: "r", refreshExpiresAtUtc: new Date(Date.now() + 864e5).toISOString() });
type Rota = (r: Route, url: URL) => Promise<void> | void;
export async function simular(page: Page, funcao: Funcao, extras: Record<string, Rota> = {}, opcoes: { senhaCerta?: string } = {}) {
  await page.addInitScript(() => localStorage.setItem("aulora.escola", "teste"));
  let logado = false;
  const base: Record<string, Rota> = {
    "GET /api/v1/public/tema": (r) => json(r, { nome: "Escola Teste", corPrincipal: "#087F83", corDestaque: "#FFFFFF", personalizado: false }),
    "GET /api/v1/features": (r) => json(r, { modulos: {}, recuperacaoSenha: false, doisFatores: false }),
    "POST /api/v1/auth/refresh": (r) => (logado ? json(r, resposta(funcao)) : json(r, { title: "Sem sessão", status: 401 }, 401)),
    "POST /api/v1/auth/login": (r) => {
      const c = r.request().postDataJSON() as { password: string };
      if (opcoes.senhaCerta && c.password !== opcoes.senhaCerta) return json(r, { title: "Usuário ou senha incorretos.", status: 401 }, 401);
      logado = true;
      return json(r, resposta(funcao));
    },
    "GET /api/v1/auth/me": (r) => (logado ? json(r, usuario(funcao)) : json(r, { title: "Não autenticado", status: 401 }, 401)),
    "POST /api/v1/auth/logout": (r) => json(r, {}),
  };
  const tabela = { ...base, ...extras };
  await page.route("http://localhost:5000/**", async (r) => {
    const req = r.request();
    const url = new URL(req.url());
    if (req.method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cors(r), "access-control-allow-headers": req.headers()["access-control-request-headers"] ?? "*", "access-control-allow-methods": "GET,POST,PUT,DELETE" } });
    const h = tabela[`${req.method()} ${url.pathname}`] ?? Object.entries(tabela).find(([k]) => k.endsWith("*") && `${req.method()} ${url.pathname}`.startsWith(k.slice(0, -1)))?.[1];
    if (h) return h(r, url);
    return json(r, { title: `Sem fixture: ${req.method()} ${url.pathname}`, status: 404 }, 404);
  });
  return { pag, json };
}

export async function entrar(page: Page, senha = "segredo") {
  await page.goto("/login");
  await page.getByLabel("Usuário").fill("teste");
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}
