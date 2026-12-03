// Pares texto/fundo que os componentes realmente usam. A galeria e os testes de contraste leem esta lista,
// então um componente novo com cor nova entra aqui e passa a ser validado nos 2 esquemas × todos os pares de marca.
import { ALVO_MIN, type Tokens } from "../theme/tokens";
import { coresDoBotao, coresDoToast, type TipoToast, type VarianteBotao } from "./cores";

export interface Par { nome: string; texto: string; fundo: string; minimo: number }

export function paresDosComponentes(t: Tokens): Par[] {
  const pares: Par[] = [
    { nome: "texto sobre fundo", texto: t.texto, fundo: t.fundo, minimo: 4.5 },
    { nome: "texto sobre superfície", texto: t.texto, fundo: t.superficie, minimo: 4.5 },
    { nome: "texto sobre superfície alternativa", texto: t.texto, fundo: t.superficieAlt, minimo: 4.5 },
    { nome: "texto suave sobre superfície", texto: t.textoSuave, fundo: t.superficie, minimo: 4.5 },
    { nome: "texto suave sobre fundo", texto: t.textoSuave, fundo: t.fundo, minimo: 4.5 },
    { nome: "texto sobre fundo tingido", texto: t.texto, fundo: t.principalSuave, minimo: 4.5 },
    { nome: "principal como texto sobre superfície", texto: t.principalTexto, fundo: t.superficie, minimo: 4.5 },
    { nome: "principal como texto sobre fundo tingido", texto: t.principalTexto, fundo: t.principalSuave, minimo: 4.5 },
    { nome: "principal como texto sobre superfície alternativa", texto: t.principalTexto, fundo: t.superficieAlt, minimo: 4.5 },
    { nome: "erro como texto sobre superfície", texto: t.erro, fundo: t.superficie, minimo: 4.5 },
    { nome: "erro como texto sobre erro suave", texto: t.erro, fundo: t.erroSuave, minimo: 4.5 },
    { nome: "texto sobre aviso suave", texto: t.texto, fundo: t.avisoSuave, minimo: 4.5 },
    { nome: "foco sobre superfície (componente)", texto: t.foco, fundo: t.superficie, minimo: 3 },
    { nome: "borda do campo ativo sobre superfície", texto: t.principal, fundo: t.superficie, minimo: 3 },
    { nome: "traço do destaque sobre superfície", texto: t.destaqueTraco, fundo: t.superficie, minimo: 1.5 },
  ];
  for (const v of ["primario", "secundario", "destrutivo", "fantasma"] as VarianteBotao[]) {
    for (const estado of [{}, { hovered: true }, { pressed: true }] as const) {
      const c = coresDoBotao(t, v, estado);
      const sobre = v === "fantasma" ? t.superficie : c.fundo;
      pares.push({ nome: `botão ${v} ${Object.keys(estado)[0] ?? "repouso"}`, texto: c.texto, fundo: v === "fantasma" && !("pressed" in estado) && !("hovered" in estado) ? t.superficie : sobre, minimo: 4.5 });
    }
  }
  for (const tipo of ["info", "sucesso", "erro"] as TipoToast[]) {
    const c = coresDoToast(t, tipo);
    pares.push({ nome: `toast ${tipo}`, texto: c.texto, fundo: c.fundo, minimo: 4.5 });
  }
  return pares;
}

export const ALVO_TOQUE_MINIMO = ALVO_MIN;
