// Tema da escola (plano Personalizado): o par vindo da API SUBSTITUI o do ambiente (RNF-15/16).
import { hexValido } from "./contraste";
import type { Esquema, Marca } from "./tokens";

export interface TemaEscola {
  nome?: string;
  logoUrl?: string;
  faviconUrl?: string;
  /** Par de cores da escola; par inválido é ignorado (cai no do ambiente). */
  marca?: Marca;
}
/** Logo: o da escola (API) vence; senão o do ambiente (EXPO_PUBLIC_LOGO_URL). Só https. */
export function logoDaEscola(escola: { logoUrl?: string | null } | null | undefined, ambiente = process.env.EXPO_PUBLIC_LOGO_URL): string | null {
  return [escola?.logoUrl, ambiente].find((u): u is string => !!u && u.startsWith("https://")) ?? null;
}

export type Preferencia = "sistema" | "claro" | "escuro";

export function resolverMarca(escola: TemaEscola | null, ambiente: Marca, avisar: (m: string) => void = () => {}): Marca {
  const m = escola?.marca;
  if (!m) return ambiente;
  if (hexValido(m.principal) && hexValido(m.destaque)) return m;
  avisar(`[tema] par de cores da escola inválido (${m.principal} / ${m.destaque}); usando o do ambiente.`);
  return ambiente;
}

export function resolverEsquema(pref: Preferencia, sistema: string | null | undefined): Esquema {
  return pref === "sistema" ? (sistema === "dark" ? "dark" : "light") : pref === "escuro" ? "dark" : "light";
}
