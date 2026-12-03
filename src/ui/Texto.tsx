import type { ReactNode } from "react";
import { Text, type TextProps } from "react-native";
import { tipografia, type Tokens, type VarianteTexto } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

type Cor = keyof Pick<Tokens, "texto" | "textoSuave" | "principalTexto" | "erro" | "sucesso" | "aviso" | "sobrePrincipal" | "destaqueTraco">;

export interface TextoProps extends Omit<TextProps, "style"> {
  variante?: VarianteTexto;
  cor?: Cor;
  centro?: boolean;
  children?: ReactNode;
}

/** Texto tipográfico do app: tamanho e peso vêm da escala, cor dos tokens. Tamanho acompanha a fonte do sistema. */
export function Texto({ variante = "corpo", cor = "texto", centro, ...resto }: TextoProps) {
  const t = useTema();
  const base = tipografia[variante];
  return (
    <Text
      {...resto}
      accessibilityRole={resto.accessibilityRole ?? (variante === "titulo" || variante === "display" ? "header" : undefined)}
      style={[base, { color: t[cor], fontVariant: ["tabular-nums"] }, centro && { textAlign: "center" }]}
    />
  );
}
