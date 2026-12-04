// Cliente HTTP único. Token em memória (fornecido por quem gere a sessão), ProblemDetails normalizado, 401 → um refresh e uma repetição.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    readonly titulo: string,
    readonly codigo?: string,
    /** Espera sugerida pelo servidor (429), em segundos. */
    readonly esperaSegundos?: number,
    /** Erros por campo (422), quando o servidor os envia. */
    readonly campos?: Record<string, string[]>,
  ) {
    super(titulo);
    this.name = "ErroApi";
  }
  get semConexao() { return this.status === 0; }
}

export interface LigacaoSessao {
  token: () => string | null;
  /** Tenta renovar a sessão (um refresh por vez). `true` se há token novo. */
  renovar: () => Promise<boolean>;
  /** Refresh recusado: a sessão acabou. */
  encerrada: () => void;
}
let sessao: LigacaoSessao | null = null;
export const ligarSessao = (s: LigacaoSessao | null) => { sessao = s; };

export interface Opcoes {
  corpo?: unknown;
  /** Upload multipart (ex.: CSV de importação); o navegador/RN define o Content-Type com o boundary. */
  form?: FormData;
  consulta?: Record<string, string | number | boolean | null | undefined>;
  sinal?: AbortSignal;
  /** `false`: sem Bearer e sem renovação (login, refresh, logout, rotas públicas). */
  auth?: boolean;
  /** Fluxo por cookie do web (refresh/logout/login): envia cookie e o header de CSRF. */
  cookie?: boolean;
}

export const CABECALHO_CLIENTE = "X-Aulora-Client";

export async function requisitar<T>(metodo: string, caminho: string, op: Opcoes = {}): Promise<T> {
  return ler<T>(await comRenovacao(metodo, caminho, op));
}

/** Download de texto (ex.: CSV de exportação), com o mesmo Bearer, renovação e erros. */
export async function requisitarTexto(metodo: string, caminho: string, op: Opcoes = {}): Promise<string> {
  const r = await comRenovacao(metodo, caminho, op);
  return r.ok ? r.text() : ler<string>(r);
}

/** Download de arquivo binário (PDF/Excel gerado pelo servidor), com o mesmo Bearer, renovação e erros. */
export async function requisitarBytes(metodo: string, caminho: string, op: Opcoes = {}): Promise<ArrayBuffer> {
  const r = await comRenovacao(metodo, caminho, op);
  return r.ok ? r.arrayBuffer() : ler<ArrayBuffer>(r);
}

async function comRenovacao(metodo: string, caminho: string, op: Opcoes): Promise<Response> {
  const r = await enviar(metodo, caminho, op);
  if (r.status === 401 && op.auth !== false && sessao) {
    if (await sessao.renovar()) {
      const de_novo = await enviar(metodo, caminho, op);
      if (de_novo.status !== 401) return de_novo;
    }
    sessao.encerrada();
    throw new ErroApi(401, "Sua sessão terminou. Entre de novo.");
  }
  return r;
}

async function enviar(metodo: string, caminho: string, op: Opcoes): Promise<Response> {
  const q = Object.entries(op.consulta ?? {}).filter(([, v]) => v != null && v !== "");
  const url = API_URL + caminho + (q.length ? "?" + new URLSearchParams(q.map(([k, v]) => [k, String(v)])).toString() : "");
  const h: Record<string, string> = { Accept: "application/json" };
  if (op.corpo !== undefined && !op.form) h["Content-Type"] = "application/json";
  const token = op.auth === false ? null : sessao?.token();
  if (token) h.Authorization = `Bearer ${token}`;
  if (op.cookie) h[CABECALHO_CLIENTE] = "web";
  try {
    return await fetch(url, {
      method: metodo, headers: h, signal: op.sinal,
      body: op.form ?? (op.corpo === undefined ? undefined : JSON.stringify(op.corpo)),
      credentials: op.cookie ? "include" : "omit",
    });
  } catch (e) {
    if (e instanceof Error && e.name === "AbortError") throw e;
    throw new ErroApi(0, "Sem conexão com o servidor.");
  }
}

async function ler<T>(r: Response): Promise<T> {
  if (r.ok) return (r.status === 204 ? undefined : await r.json().catch(() => undefined)) as T;
  const p = (await r.json().catch(() => null)) as { title?: string; detail?: string; codigo?: string; errors?: Record<string, string[]> } | null;
  const espera = Number(r.headers.get("Retry-After"));
  throw new ErroApi(r.status, p?.detail ?? p?.title ?? "", p?.codigo, espera > 0 ? espera : undefined, p?.errors);
}

/** Texto em português para mostrar ao usuário. Nunca inclui dado pessoal. */
export function mensagemDeErro(e: unknown): string {
  if (!(e instanceof ErroApi)) return "Algo deu errado. Tente de novo.";
  switch (true) {
    case e.status === 0: return "Sem conexão com o servidor. Confira a internet e tente de novo.";
    case e.status === 401: return e.titulo || "Usuário ou senha incorretos.";
    case e.status === 403: return e.titulo || "Você não tem permissão para isso.";
    case e.status === 404: return "Não encontramos o que você pediu.";
    case e.status === 429: return `Muitas tentativas. Tente de novo ${e.esperaSegundos ? `em ${textoEspera(e.esperaSegundos)}` : "em instantes"}.`;
    case e.status >= 500: return "O servidor teve um problema. Tente de novo em instantes.";
    default: return e.titulo || "Não foi possível concluir.";
  }
}

export function textoEspera(s: number): string {
  return s < 90 ? `${Math.ceil(s)} segundos` : `${Math.ceil(s / 60)} minutos`;
}
