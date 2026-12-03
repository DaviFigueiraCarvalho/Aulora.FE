import type { ReactNode } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { breakpoints, espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

/** Largura máxima do conteúdo de leitura/formulário; telas de grade usam `larga`. */
const LARGURA_TEXTO = 720;

export function Tela({
  children, rolavel = true, larga, semPadding,
}: { children: ReactNode; rolavel?: boolean; larga?: boolean; semPadding?: boolean }) {
  const t = useTema();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pad = semPadding ? 0 : width >= breakpoints.medio ? espaco.xl : espaco.lg;
  const miolo = { width: "100%", maxWidth: larga ? undefined : LARGURA_TEXTO, alignSelf: larga ? "stretch" : "flex-start", padding: pad, gap: espaco.lg } as const;
  const base = { flex: 1, backgroundColor: t.fundo, paddingLeft: ins.left, paddingRight: ins.right, paddingBottom: ins.bottom } as const;
  return rolavel ? (
    <ScrollView style={base} contentContainerStyle={miolo} keyboardShouldPersistTaps="handled">{children}</ScrollView>
  ) : (
    <View style={[base, miolo]}>{children}</View>
  );
}
