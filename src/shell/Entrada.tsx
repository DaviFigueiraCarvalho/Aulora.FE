import type { ReactNode } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useEscola } from "@/escola/EscolaProvider";
import { logoDaEscola } from "@/theme/escola";
import { breakpoints, espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "@/ui";

/** Moldura das telas de entrada: faixa/painel na cor principal com a identidade da escola; formulário ao lado (largo) ou abaixo (celular). */
export function Entrada({ titulo, children }: { titulo: string; children: ReactNode }) {
  const t = useTema();
  const { tema } = useEscola();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const largo = width >= breakpoints.largo;
  const logo = logoDaEscola(tema);
  const marca = (
    <View style={{ backgroundColor: t.principal, padding: largo ? espaco.xxxl : espaco.xl, paddingTop: (largo ? espaco.xxxl : espaco.xl) + ins.top, flex: largo ? 1 : undefined, justifyContent: largo ? "flex-end" : "flex-start", gap: espaco.md }}>
      {logo ? <Image source={{ uri: logo }} accessibilityLabel={`Logo de ${tema?.nome ?? "escola"}`} accessibilityIgnoresInvertColors style={{ width: 56, height: 56 }} resizeMode="contain" /> : null}
      <Texto variante={largo ? "display" : "titulo"} cor="sobrePrincipal" accessibilityRole="header">{tema?.nome ?? "Aulora"}</Texto>
    </View>
  );
  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: t.fundo, flexDirection: largo ? "row" : "column" }}>
      {marca}
      <ScrollView style={{ flex: largo ? 1 : undefined }} contentContainerStyle={{ padding: largo ? espaco.xxxl : espaco.xl, paddingBottom: espaco.xl + ins.bottom, gap: espaco.lg, maxWidth: 440, width: "100%" }} keyboardShouldPersistTaps="handled">
        <Texto variante="subtitulo" accessibilityRole="header">{titulo}</Texto>
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
