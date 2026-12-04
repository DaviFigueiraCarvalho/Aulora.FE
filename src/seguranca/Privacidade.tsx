import { useEffect, useState, type ReactNode } from "react";
import { AppState, StyleSheet, View } from "react-native";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "@/ui";

/** Cobre o app quando ele sai de foco (seletor de apps), para a miniatura não mostrar dado de aluno. No web cobre ao trocar de aba. */
export function Privacidade({ children }: { children: ReactNode }) {
  const t = useTema();
  const [coberto, setCoberto] = useState(false);
  useEffect(() => {
    const s = AppState.addEventListener("change", (e) => setCoberto(e !== "active"));
    return () => s.remove();
  }, []);
  return (
    <>
      {children}
      {coberto ? <View style={[StyleSheet.absoluteFill, { backgroundColor: t.principal, alignItems: "center", justifyContent: "center" }]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants"><Texto variante="titulo" cor="sobrePrincipal">Aulora</Texto></View> : null}
    </>
  );
}
