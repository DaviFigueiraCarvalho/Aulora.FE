// Gestor de sessão (sem React, testável). Access token só em memória; um único refresh por vez.
import { ErroApi } from "@/api/client";
import type { LoginRequest, LoginResponse, UsuarioAtual } from "@/api/auth";

export type EstadoSessao =
  | { tipo: "restaurando" }
  | { tipo: "anonima"; aviso?: string }
  /** Servidor inalcançável ao restaurar: o refresh token continua guardado, tente de novo. */
  | { tipo: "indisponivel" }
  | { tipo: "autenticada"; usuario: UsuarioAtual };

export interface DepsSessao {
  web: boolean;
  lerRefresh: () => Promise<string | null>;
  gravarRefresh: (t: string | null) => Promise<void>;
  login: (c: LoginRequest, web: boolean) => Promise<LoginResponse>;
  refresh: (t: string | null, web: boolean) => Promise<LoginResponse>;
  logout: (t: string | null, web: boolean) => Promise<void>;
  logoutAll: () => Promise<void>;
  usuarioAtual: () => Promise<UsuarioAtual>;
  /** Limpa o cache offline do aparelho. `voluntario` = a pessoa saiu; sessão expirada preserva lançamentos ainda não enviados. */
  limparLocal?: (voluntario: boolean) => Promise<void>;
}

export function criarGestor(d: DepsSessao) {
  let token: string | null = null;
  let estado: EstadoSessao = { tipo: "restaurando" };
  let emVoo: Promise<boolean> | null = null;
  const ouvintes = new Set<() => void>();
  const definir = (e: EstadoSessao) => { estado = e; ouvintes.forEach((f) => f()); };

  async function aplicar(r: LoginResponse): Promise<void> {
    token = r.accessToken ?? null;
    if (!d.web) await d.gravarRefresh(r.refreshToken ?? null);
  }
  async function apagar(aviso?: string, voluntario = false) {
    token = null;
    await d.gravarRefresh(null).catch(() => {});
    await d.limparLocal?.(voluntario).catch(() => {});
    definir({ tipo: "anonima", aviso });
  }

  /** Um refresh por vez: chamadas concorrentes esperam o mesmo. Recusa do servidor = sessão encerrada (false). */
  function renovar(): Promise<boolean> {
    emVoo ??= (async () => {
      try {
        const guardado = d.web ? null : await d.lerRefresh();
        if (!d.web && !guardado) return false;
        await aplicar(await d.refresh(guardado, d.web));
        return true;
      } catch (e) {
        if (e instanceof ErroApi && (e.status === 401 || e.status === 403)) return false;
        throw e;
      } finally { emVoo = null; }
    })();
    return emVoo;
  }

  async function carregarUsuario() {
    const usuario = await d.usuarioAtual();
    definir({ tipo: "autenticada", usuario });
  }

  return {
    estado: () => estado,
    token: () => token,
    assinar: (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    renovar,
    /** Chamado pelo cliente HTTP quando o refresh falhou durante uma requisição. */
    encerrada: () => { void apagar("Sua sessão terminou. Entre de novo."); },

    /** Ao abrir o app: restaura em silêncio. Só vai ao login se o servidor recusar. */
    async restaurar() {
      definir({ tipo: "restaurando" });
      try {
        if (!(await renovar())) return await apagar();
        await carregarUsuario();
      } catch (e) {
        if (e instanceof ErroApi && e.status === 401) return apagar("Sua sessão terminou. Entre de novo.");
        definir({ tipo: "indisponivel" });
      }
    },

    async entrar(c: Omit<LoginRequest, "cliente">) {
      await aplicar(await d.login({ ...c, cliente: d.web ? "Web" : "App" }, d.web));
      await carregarUsuario();
    },

    /** Relê `/auth/me` (ex.: após trocar a senha provisória ou ativar o 2FA). */
    recarregarUsuario: carregarUsuario,

    async sair() {
      const t = d.web ? null : await d.lerRefresh();
      await d.logout(t, d.web).catch(() => {}); // sem rede: sai localmente mesmo assim
      await apagar(undefined, true);
    },

    async sairDeTodos() {
      await d.logoutAll(); // exige o servidor: se falhar o usuário precisa saber
      await apagar(undefined, true);
    },
  };
}
export type GestorSessao = ReturnType<typeof criarGestor>;
