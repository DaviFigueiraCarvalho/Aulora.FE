// Cores dos componentes por variante/estado. Puro (sem React Native): usado pelos componentes, pela galeria e pelos testes.
import { corSobre } from "../theme/contraste";
import type { Tokens } from "../theme/tokens";

export type VarianteBotao = "primario" | "secundario" | "destrutivo" | "fantasma";
export type TipoToast = "info" | "sucesso" | "erro";

/** Cores de cada variante/estado. Pura: a galeria e os testes de contraste usam a mesma função. */
export function coresDoBotao(t: Tokens, v: VarianteBotao, e: { pressed?: boolean; hovered?: boolean; desabilitado?: boolean }) {
  if (e.desabilitado) return { fundo: t.desabilitado, texto: t.sobreDesabilitado, borda: t.borda };
  switch (v) {
    case "primario":
      {
      // No escuro hover/pressed CLAREIAM o fundo: o texto é recalculado por estado, senão perde contraste.
      const fundo = e.pressed ? t.principalPressed : e.hovered ? t.principalHover : t.principal;
      return { fundo, texto: fundo === t.principal ? t.sobrePrincipal : corSobre(fundo), borda: "transparent" };
    }
    case "destrutivo":
      return { fundo: t.erro, texto: t.sobreErro, borda: "transparent" };
    case "secundario":
      return { fundo: e.pressed ? t.principalSuave : e.hovered ? t.superficieAlt : t.superficie, texto: t.principalTexto, borda: t.principal };
    default:
      return { fundo: e.pressed ? t.principalSuave : e.hovered ? t.superficieAlt : "transparent", texto: t.principalTexto, borda: "transparent" };
  }
}

/** Cores do toast por tipo; pura (usada pelos testes de contraste). */
export const coresDoToast = (t: Tokens, tipo: TipoToast) =>
  tipo === "erro" ? { fundo: t.erroSuave, texto: t.texto, borda: t.erro }
  : tipo === "sucesso" ? { fundo: t.sucessoSuave, texto: t.texto, borda: t.sucesso }
  : { fundo: t.superficie, texto: t.texto, borda: t.borda };

