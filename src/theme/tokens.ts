// ÚNICO lugar com hex. Tudo é derivado do par PRINCIPAL + DESTAQUE (design bicolor).
import { contraste, corSobre, garantirContraste, hexValido, misturar } from "./contraste";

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
  principal: string; principalHover: string; principalPressed: string; principalSuave: string; sobrePrincipal: string;
  /** Destaque como preenchimento (CTA, item ativo). Escasso. */
  destaque: string; sobreDestaque: string;
  /** Destaque legível como traço/texto sobre `superficie` (≥ 3:1). */
  destaqueTraco: string;
  foco: string; desabilitado: string; sobreDesabilitado: string;
  erro: string; erroSuave: string; sucesso: string; aviso: string; avisoSuave: string;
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

  // Destaque como traço sobre a superfície: se a cor de marca não alcança 3:1 (ex.: branco),
  // usa o principal escurecido, para o destaque nunca sumir.
  const d = garantirContraste(marca.destaque, superficie, 3);
  const destaqueTraco = d.ajustada && contraste(marca.destaque, superficie) < 1.5 ? misturar(principal, "#000000", 0.2) : d.cor;
  if (d.ajustada) avisar(`[tema] destaque ${marca.destaque} não tem 3:1 sobre a superfície (${esquema}); traço usa ${destaqueTraco}.`);

  const sem = SEMANTICA[esquema];
  return {
    esquema, fundo, superficie, superficieAlt, borda, texto, textoSuave,
    principal, principalHover: misturar(principal, alvo, 0.12), principalPressed: misturar(principal, alvo, 0.24),
    principalSuave, sobrePrincipal: corSobre(principal),
    destaque: marca.destaque, sobreDestaque: corSobre(marca.destaque), destaqueTraco,
    foco: claro ? misturar(principal, "#000000", 0.3) : misturar(principal, "#ffffff", 0.4),
    desabilitado: superficieAlt, sobreDesabilitado: textoSuave,
    erro: sem.erro, erroSuave: claro ? "#FBE9E7" : "#4A1F1C", sucesso: sem.sucesso,
    aviso: sem.aviso, avisoSuave: claro ? "#FFF4DB" : "#4A3A12",
  };
}

export const espaco = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const raio = { sm: 6, md: 10 } as const;
export const fonte = { pequena: 12, corpo: 15, titulo: 18, grande: 22 } as const;
export const ALVO_MIN = 44;
