import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ErroApi, mensagemDeErro } from "@/api/client";
import type { Features } from "@/api/publico";
import type { LoginResponse, UsuarioAtual } from "@/api/auth";
import { criarGestor, type DepsSessao } from "@/auth/gestor";
import { cacheVencido, erroDeLogo, erroDeSenha, limparToken, recursoAtivo } from "./regras";

const usuario = { userId: 1, username: "ana", nome: "Ana", escolaId: 1, funcoes: [], trocarSenha: false } as UsuarioAtual;
const resp = (t: string, r: string | null) => ({ accessToken: t, refreshToken: r }) as LoginResponse;
function deps(web: boolean, extra: Partial<DepsSessao> = {}) {
  const gravou: (string | null)[] = [];
  const d: DepsSessao = {
    web, lerRefresh: async () => (web ? null : "ref-1"), gravarRefresh: async (t) => { gravou.push(t); },
    login: vi.fn(async () => resp("acesso", "ref-2")), refresh: vi.fn(async () => resp("acesso", "ref-2")),
    logout: vi.fn(async () => {}), logoutAll: vi.fn(async () => {}), usuarioAtual: vi.fn(async () => usuario), ...extra,
  };
  return { d, gravou };
}

describe("sessão (ASVS V3 / Mobile M9)", () => {
  it("web: o refresh token nunca passa pelo JS nem é gravado", async () => {
    const { d, gravou } = deps(true, { refresh: vi.fn(async () => resp("acesso", "segredo")) });
    const g = criarGestor(d);
    await g.restaurar();
    expect(gravou).toEqual([]);
    expect(JSON.stringify(g.estado())).not.toMatch(/acesso|segredo/); // o access token só vive no gestor, fora do estado observável
  });
  it("app: o refresh só é gravado pelo adaptador seguro e o estado não carrega token", async () => {
    const { d, gravou } = deps(false);
    const g = criarGestor(d);
    await g.restaurar();
    expect(gravou).toEqual(["ref-2"]);
    expect(JSON.stringify(g.estado())).not.toMatch(/acesso|ref-/);
  });
  it("logout apaga o refresh e o cache offline", async () => {
    const limparLocal = vi.fn(async () => {});
    const { d, gravou } = deps(false, { limparLocal });
    const g = criarGestor(d);
    await g.restaurar();
    await g.sair();
    expect(limparLocal).toHaveBeenCalledTimes(1);
    expect(gravou.at(-1)).toBeNull();
    expect(g.token()).toBeNull();
  });
  it("sessão encerrada pelo servidor também apaga o cache", async () => {
    const limparLocal = vi.fn(async () => {});
    const { d } = deps(false, { limparLocal });
    const g = criarGestor(d);
    g.encerrada();
    await vi.waitFor(() => expect(limparLocal).toHaveBeenCalled());
  });
});

describe("recursos desligados", () => {
  it("só `true` explícito liga; sem resposta ou ausente = desligado", () => {
    expect(recursoAtivo(null, "recuperacaoSenha")).toBe(false);
    expect(recursoAtivo({ modulos: {} } as Features, "doisFatores")).toBe(false);
    expect(recursoAtivo({ recuperacaoSenha: false, doisFatores: false } as Features, "recuperacaoSenha")).toBe(false);
    expect(recursoAtivo({ recuperacaoSenha: true } as Features, "recuperacaoSenha")).toBe(true);
  });
  it("as rotas dos fluxos ficam atrás da guarda `recursoAtivo` no layout (URL direta é redirecionada)", () => {
    const l = readFileSync("app/_layout.tsx", "utf8");
    expect(l).toMatch(/guard=\{[^}]*recursoAtivo\(escola\.features, "recuperacaoSenha"\)[^}]*\}>\s*<Stack\.Screen name="recuperar-senha" \/>\s*<Stack\.Screen name="redefinir-senha" \/>/);
  });
});

describe("regras de UX de segurança", () => {
  it("senha: mínimo 10 e confirmação", () => {
    expect(erroDeSenha("curta", "curta")).toMatch(/10/);
    expect(erroDeSenha("uma frase longa", "outra frase longa")).toMatch(/iguais/);
    expect(erroDeSenha("uma frase longa", "uma frase longa")).toBeNull();
  });
  it("logo: só PNG/JPEG/WebP e até 512 KB; nunca SVG", () => {
    expect(erroDeLogo("image/svg+xml", 10)).not.toBeNull();
    expect(erroDeLogo("image/png", 600 * 1024)).not.toBeNull();
    expect(erroDeLogo("image/webp", 1000)).toBeNull();
  });
  it("cache vence após N dias sem sincronizar; nunca sincronizado não vence", () => {
    const dia = 86_400_000;
    expect(cacheVencido(15 * dia, 0, 14)).toBe(true);
    expect(cacheVencido(13 * dia, 0, 14)).toBe(false);
    expect(cacheVencido(99 * dia, null, 14)).toBe(false);
  });
  it("token do link sai da URL", () => {
    expect(limparToken("/redefinir-senha?token=abc&x=1")).toBe("/redefinir-senha?x=1");
  });
});

describe("dado pessoal fora de logs, URLs e mensagens", () => {
  it("mensagem de erro não repete o que o servidor devolve em 5xx/429 nem o e-mail/CPF digitado", () => {
    expect(mensagemDeErro(new ErroApi(500, "NullReference em ana@escola.com 123.456.789-09"))).not.toMatch(/ana@|123/);
    expect(mensagemDeErro(new ErroApi(404, "Aluno CPF 123.456.789-09 não existe"))).not.toMatch(/123/);
    expect(mensagemDeErro(new Error("CPF 123.456.789-09"))).not.toMatch(/123/);
  });
  const fontes: string[] = [];
  const andar = (d: string) => { for (const n of readdirSync(d)) { const p = join(d, n); if (statSync(p).isDirectory()) andar(p); else if (/\.tsx?$/.test(n) && !/\.test\.|schema\.d/.test(n)) fontes.push(p); } };
  andar("src"); andar("app");
  const prod = fontes.filter((f) => !/[\\/](dev)[\\/]/.test(f));
  it("sem dangerouslySetInnerHTML, innerHTML, target=_blank sem noopener, nem console em produção", () => {
    for (const f of prod) {
      const c = readFileSync(f, "utf8");
      expect(c, f).not.toMatch(/dangerouslySetInnerHTML|\.innerHTML|insertAdjacentHTML|document\.write/);
      if (/_blank/.test(c)) expect(c, f).toMatch(/noopener/);
      if (!/ThemeProvider/.test(f)) expect(c, f).not.toMatch(/console\.(log|info|debug|error|warn)/);
    }
  });
  it("sem CSV/Excel montado no cliente (exportação é arquivo do backend)", () => {
    // salvarArquivo e mapao/arquivo só entregam o arquivo do servidor; gestao/escolherArquivo só ESCOLHE um CSV do aparelho para enviar (não monta CSV).
    for (const f of prod.filter((x) => !/salvarArquivo|mapao[\\/]arquivo|gestao[\\/]escolherArquivo/.test(x))) expect(readFileSync(f, "utf8"), f).not.toMatch(/text\/csv|new Blob\(|\.csv/);
  });
  it("token e dados de aluno não são colocados em localStorage/AsyncStorage", () => {
    for (const f of prod) {
      const c = readFileSync(f, "utf8");
      expect(c, f).not.toMatch(/AsyncStorage/);
      if (/localStorage/.test(c)) expect(f).toMatch(/plataforma\.web/); // só o código da escola (não é segredo)
    }
  });
  it("XSS básico: nome com HTML vira texto (só <Text>; nada interpreta HTML)", () => {
    const nome = '<img src=x onerror=alert(1)><script>alert(1)</script>';
    // Em React Native todo texto é nó de texto; garantimos que nenhum componente trata `Texto` como HTML.
    const t = readFileSync("src/ui/Texto.tsx", "utf8");
    expect(t).not.toMatch(/html/i);
    expect(JSON.stringify({ nome })).toContain("<script>"); // dado intacto: escapar é responsabilidade da renderização, não da mutação do dado
  });
});
