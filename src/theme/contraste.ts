// WCAG 2.x: contraste e ajuste automático de tom (RNF-17). Puro, sem React.
export type Rgb = [number, number, number];

export function hexValido(v: string | undefined): v is string {
  return typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v);
}

export function hexParaRgb(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbParaHex([r, g, b]: Rgb): string {
  const c = (x: number) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function luminancia(hex: string): number {
  const [r, g, b] = hexParaRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contraste(a: string, b: string): number {
  const [hi, lo] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** Mistura `a` com `b`; t=0 → a, t=1 → b. */
export function misturar(a: string, b: string, t: number): string {
  const [x, y] = [hexParaRgb(a), hexParaRgb(b)];
  return rgbParaHex([0, 1, 2].map((i) => x[i]! + (y[i]! - x[i]!) * t) as Rgb);
}

/** `#RRGGBB` + alfa → `rgba(...)` (sombras e véus translúcidos). */
export function comAlfa(hex: string, a: number): string {
  const [r, g, b] = hexParaRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/**
 * Escurece (ou clareia) `fg` até atingir `min` contra `bg`. Retorna o tom ajustado
 * e se houve ajuste, para o chamador avisar no log de desenvolvimento.
 */
export function garantirContraste(fg: string, bg: string, min: number): { cor: string; ajustada: boolean } {
  if (contraste(fg, bg) >= min) return { cor: fg, ajustada: false };
  const alvo = luminancia(bg) > 0.4 ? "#000000" : "#ffffff";
  for (let t = 0.05; t <= 1.0001; t += 0.05) {
    const cor = misturar(fg, alvo, t);
    if (contraste(cor, bg) >= min) return { cor, ajustada: true };
  }
  return { cor: alvo, ajustada: true };
}

/** Texto sobre uma cor: o de maior contraste entre dois polos derivados da própria cor. */
export function corSobre(bg: string): string {
  const escuro = misturar(bg, "#000000", 0.88);
  const claro = misturar(bg, "#ffffff", 0.96);
  const melhor = contraste(escuro, bg) >= contraste(claro, bg) ? escuro : claro;
  if (contraste(melhor, bg) >= 4.5) return melhor;
  return contraste("#000000", bg) >= contraste("#ffffff", bg) ? "#000000" : "#ffffff";
}
