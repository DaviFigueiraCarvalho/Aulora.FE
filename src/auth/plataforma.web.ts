// Adaptador WEB: o refresh token vive só no cookie HttpOnly do servidor (o JS nunca o lê); nada de token em localStorage.
export const CLIENTE_WEB = true;
const ESCOLA = "aulora.escola";
const BASE = (process.env.EXPO_PUBLIC_BASE_DOMAIN ?? "").trim().replace(/^\./, "").toLowerCase();

export const lerRefresh = async (): Promise<string | null> => null;
export const gravarRefresh = async (_t: string | null): Promise<void> => {};
// Só o código da escola (não é segredo) é lembrado, para desenvolvimento sem subdomínio.
export const lerEscolaSalva = async (): Promise<string | null> => globalThis.localStorage?.getItem(ESCOLA) ?? null;
export const gravarEscolaSalva = async (c: string | null): Promise<void> => {
  if (c) globalThis.localStorage?.setItem(ESCOLA, c); else globalThis.localStorage?.removeItem(ESCOLA);
};
/** Subdomínio da escola (https://{escola}.{dominio base}); o servidor também o deduz do Origin. */
export const escolaDoHost = (): string | null => {
  const host = globalThis.location?.hostname.toLowerCase() ?? "";
  if (!BASE || !host.endsWith("." + BASE)) return null;
  const sub = host.slice(0, -(BASE.length + 1));
  return sub && !sub.includes(".") && sub !== "api" && sub !== "admin" ? sub : null;
};
export const nomeDoDispositivo = (): string => "web";
