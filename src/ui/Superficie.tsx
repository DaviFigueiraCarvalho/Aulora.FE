import type { ReactNode } from "react";
import { View, type ViewProps } from "react-native";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

export interface SuperficieProps extends Omit<ViewProps, "style"> {
  /** `alt` = faixa de agrupamento sobre a superfície; `suave` = fundo tingido da principal. */
  tom?: "base" | "alt" | "suave";
  semPadding?: boolean;
  children?: ReactNode;
}

/** Bloco de conteúdo. Borda de 1px, sem sombra: em repouso a profundidade vem do tom, não de elevação. */
export function Superficie({ tom = "base", semPadding, ...resto }: SuperficieProps) {
  const t = useTema();
  const fundo = tom === "alt" ? t.superficieAlt : tom === "suave" ? t.principalSuave : t.superficie;
  return (
    <View
      {...resto}
      style={{ backgroundColor: fundo, borderWidth: 1, borderColor: t.borda, borderRadius: raio.md, padding: semPadding ? 0 : espaco.lg }}
    />
  );
}
