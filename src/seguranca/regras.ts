// Regras puras de segurança do cliente. Tudo aqui é UX: o servidor decide (ASVS V5/V2).
import type { Features } from "@/api/publico";

export type Recurso = "recuperacaoSenha" | "doisFatores";
/** Só `true` explícito liga. Sem resposta de `/features` = desligado. */
export const recursoAtivo = (f: Features | null | undefined, r: Recurso): boolean => f?.[r] === true;

export const SENHA_MINIMA = 10;
export function erroDeSenha(nova: string, confirmacao: string): string | null {
  if (nova.length < SENHA_MINIMA) return `Use pelo menos ${SENHA_MINIMA} caracteres.`;
  if (nova !== confirmacao) return "As senhas não são iguais.";
  return null;
}

const TIPOS_LOGO = ["image/png", "image/jpeg", "image/webp"] as const;
export const LOGO_MAX_BYTES = 512 * 1024;
/** Só UX (RNF/ASVS V12): o servidor valida e reprocessa. SVG nunca. */
export function erroDeLogo(tipo: string | null | undefined, bytes: number): string | null {
  if (!tipo || !(TIPOS_LOGO as readonly string[]).includes(tipo.toLowerCase())) return "Use uma imagem PNG, JPEG ou WebP.";
  if (bytes > LOGO_MAX_BYTES) return `A imagem passa de ${LOGO_MAX_BYTES / 1024} KB.`;
  return null;
}

/** Cache offline vencido? `ultima` = ms da última sincronização; nunca sincronizou = nada a apagar. */
export function cacheVencido(agora: number, ultima: number | null, dias: number): boolean {
  return ultima !== null && agora - ultima > dias * 86_400_000;
}

/** Remove o token da URL assim que lido (não fica no histórico nem em captura de tela). */
export const limparToken = (url: string): string => { const u = new URL(url, "http://x"); u.searchParams.delete("token"); return u.pathname + u.search; };
