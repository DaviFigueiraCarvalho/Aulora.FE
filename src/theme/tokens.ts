// ÚNICO lugar com hex. Tudo é derivado do par PRINCIPAL + DESTAQUE (design bicolor).
import { comAlfa, contraste, corSobre, garantirContraste, hexValido, misturar } from "./contraste";

export type Esquema = "light" | "dark";

/** Par padrão = .env.example (decisão do dono). Usado quando o ambiente é inválido em produção. */
export const MARCA_PADRAO = { principal: "#087F83", destaque: "#FFFFFF" } as const;
export interface Marca { principal: string; destaque: string }

/** Lê o par do ambiente. Dev: falha explícita. Produção: cai no padrão. */
export function marcaDoAmbiente(
  principal = process.env.EXPO_PUBLIC_COLOR_MAIN,
  destaque = process.env.EXPO_PUBLIC_COLOR_ACCENT,
  dev: boolean = typeof __DEV__ !== "undefined" && __DEV__,
): Marca {
  if (hexValido(principal) && hexValido(destaque)) return { principal, destaque };
  if (dev) throw new Error(`EXPO_PUBLIC_COLOR_MAIN/ACCENT inválidos (esperado #RRGGBB): "${principal}" / "${destaque}"`);
  return { ...MARCA_PADRAO };
}

// Semânticas fixas, independentes da marca.
const SEMANTICA = {
  light: { erro: "#B3261E", sucesso: "#1B6E3C", aviso: "#8A5A00" },
  dark: { erro: "#F2B8B5", sucesso: "#8FD3A3", aviso: "#F0C36B" },
} as const;

export interface Tokens {
  esquema: Esquema;
  fundo: string; superficie: string; superficieAlt: string; borda: string;
  texto: string; textoSuave: string;
  /** Principal como TEXTO (links, botão secundário): ≥ 4,5:1 sobre superfície, superfície alternativa, fundo e fundo tingido. */
  principalTexto: string;
  principal: string; principalHover: string; principalPressed: string; principalSuave: string; sobrePrincipal: string;
  /** Destaque como preenchimento (CTA, item ativo). Escasso. */
  destaque: string; sobreDestaque: string;
  /** Destaque legível como traço/texto sobre `superficie` (≥ 3:1). */
  destaqueTraco: string;
  foco: string; desabilitado: string; sobreDesabilitado: string;
  erro: string; erroSuave: string; sobreErro: string; sucesso: string; sucessoSuave: string; aviso: string; avisoSuave: string;
  /** Escala de 10 tons da principal, do mais claro (0) ao mais escuro (9). */
  escala: readonly string[];
  /** Véu atrás de modais. */
  veu: string;
  /** Sombras (`boxShadow`): só para o que flutua (menu, diálogo, toast). Superfícies em repouso usam borda. */
  elevacao: { flutuante: string; modal: string };
}

export function criarTokens(marca: Marca, esquema: Esquema, avisar: (m: string) => void = () => {}): Tokens {
  const claro = esquema === "light";
  const polo = claro ? "#ffffff" : "#000000";
  const fundo = claro ? misturar(marca.principal, "#ffffff", 0.96) : misturar(marca.principal, "#000000", 0.88);
  const superficie = claro ? "#ffffff" : misturar(marca.principal, "#000000", 0.82);
  const superficieAlt = claro ? misturar(marca.principal, "#ffffff", 0.92) : misturar(marca.principal, "#000000", 0.74);
  const borda = claro ? misturar(marca.principal, "#ffffff", 0.78) : misturar(marca.principal, "#ffffff", 0.22);
  const texto = claro ? misturar(marca.principal, "#000000", 0.85) : misturar(marca.principal, "#ffffff", 0.93);
  const textoSuave = garantirContraste(misturar(texto, polo, 0.35), superficie, 4.5).cor;

  // Principal: contraste contra a superfície (texto/ícone/traço ≥ 4,5 no claro; ≥ 3 no escuro).
  const p = garantirContraste(marca.principal, superficie, claro ? 4.5 : 3);
  if (p.ajustada) avisar(`[tema] principal ${marca.principal} ajustada para ${p.cor} (contraste, ${esquema}).`);
  const principal = p.cor;
  const alvo = claro ? "#000000" : "#ffffff";
  const principalSuave = claro ? misturar(principal, "#ffffff", 0.88) : misturar(principal, "#000000", 0.6);

  // Principal como texto: o traço/ícone aceita 3:1, mas texto pede 4,5:1 em todos os fundos em que aparece.
  const principalTexto = [superficie, superficieAlt, fundo, principalSuave].reduce((c, bg) => garantirContraste(c, bg, 4.5).cor, principal);

  // Destaque como traço sobre a superfície: se a cor de marca não alcança 3:1 (ex.: branco),
  // usa o principal escurecido, para o destaque nunca sumir.
  const d = garantirContraste(marca.destaque, superficie, 3);
  const destaqueTraco = d.ajustada && contraste(marca.destaque, superficie) < 1.5 ? misturar(principal, "#000000", 0.2) : d.cor;
  if (d.ajustada) avisar(`[tema] destaque ${marca.destaque} não tem 3:1 sobre a superfície (${esquema}); traço usa ${destaqueTraco}.`);

  const sem = SEMANTICA[esquema];
  const sombra = misturar(marca.principal, "#000000", 0.85);
  return {
    esquema, fundo, superficie, superficieAlt, borda, texto, textoSuave,
    principalTexto, principal, principalHover: misturar(principal, alvo, 0.12), principalPressed: misturar(principal, alvo, 0.24),
    principalSuave, sobrePrincipal: corSobre(principal),
    destaque: marca.destaque, sobreDestaque: corSobre(marca.destaque), destaqueTraco,
    foco: claro ? misturar(principal, "#000000", 0.3) : misturar(principal, "#ffffff", 0.4),
    desabilitado: superficieAlt, sobreDesabilitado: textoSuave,
    erro: sem.erro, sobreErro: corSobre(sem.erro), erroSuave: claro ? "#FBE9E7" : "#4A1F1C",
    sucesso: sem.sucesso, sucessoSuave: claro ? "#E4F3E9" : "#1B3A27",
    aviso: sem.aviso, avisoSuave: claro ? "#FFF4DB" : "#4A3A12",
    escala: Array.from({ length: 10 }, (_, i) =>
      i < 5 ? misturar(principal, "#ffffff", 0.92 - i * 0.2) : misturar(principal, "#000000", (i - 4) * 0.15),
    ),
    veu: comAlfa(sombra, claro ? 0.45 : 0.65),
    elevacao: {
      flutuante: `0px 4px 14px ${comAlfa(sombra, claro ? 0.16 : 0.5)}`,
      modal: `0px 12px 32px ${comAlfa(sombra, claro ? 0.22 : 0.6)}`,
    },
  };
}

export const espaco = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32, xxxl: 48 } as const;
/** Cantos pouco arredondados: caderno de chamada, não app de consumo. `pilula` só para chips/status. */
export const raio = { sm: 6, md: 10, lg: 14, pilula: 999 } as const;
export const fonte = { pequena: 12, corpo: 15, titulo: 18, grande: 22 } as const;
export const ALVO_MIN = 44;
export const ANEL_FOCO = 2;

/** Escala tipográfica (razão ~1,2). Fonte do sistema: nativa em cada plataforma, sem download. */
export const tipografia = {
  legenda: { fontSize: 12, lineHeight: 16, fontWeight: "500", letterSpacing: 0.2 },
  rotulo: { fontSize: 13, lineHeight: 18, fontWeight: "600", letterSpacing: 0.1 },
  corpo: { fontSize: 15, lineHeight: 22, fontWeight: "400", letterSpacing: 0 },
  corpoForte: { fontSize: 15, lineHeight: 22, fontWeight: "600", letterSpacing: 0 },
  subtitulo: { fontSize: 18, lineHeight: 24, fontWeight: "600", letterSpacing: -0.1 },
  titulo: { fontSize: 24, lineHeight: 30, fontWeight: "700", letterSpacing: -0.3 },
  display: { fontSize: 32, lineHeight: 38, fontWeight: "700", letterSpacing: -0.6 },
} as const;
export type VarianteTexto = keyof typeof tipografia;

export const movimento = {
  rapido: 120,
  base: 200,
  lento: 320,
  /** cubic-bezier de saída exponencial (ease-out): entra rápido, assenta devagar. */
  curva: [0.22, 1, 0.36, 1] as const,
} as const;

export const breakpoints = { medio: 600, largo: 960 } as const;
/** QR sempre preto sobre branco: leitores exigem contraste máximo, independe da marca e do modo escuro. */
export const QR = { fundo: "#FFFFFF", tinta: "#000000" } as const;
