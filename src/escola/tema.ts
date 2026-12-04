import type { TemaPublico } from "@/api/publico";
import type { TemaEscola } from "@/theme/escola";

/** Plano Personalizado: o par da escola substitui o do ambiente. No Padrão, só nome/logo/favicon. */
export function temaDaEscola(t: TemaPublico): TemaEscola {
  return {
    nome: t.nome ?? undefined,
    logoUrl: t.logoUrl ?? undefined,
    faviconUrl: t.faviconUrl ?? undefined,
    marca: t.personalizado && t.corPrincipal && t.corDestaque ? { principal: t.corPrincipal, destaque: t.corDestaque } : undefined,
  };
}
