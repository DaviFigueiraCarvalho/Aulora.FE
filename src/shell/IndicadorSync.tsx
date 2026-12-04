import { Pressable } from "react-native";
import { useRouter } from "expo-router";
import { useOnline } from "@/offline/useOnline";
import { textoDoIndicador } from "@/offline/regras";
import { useSync } from "@/offline/useSync";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "@/ui";
import { alvoMinimo, anelFoco, type EstadoPressable } from "@/ui/estado";

/** Indicador permanente do professor: o que ainda não chegou ao servidor. Sempre em texto; toque abre os pendentes. */
export function IndicadorSync() {
  const t = useTema();
  const r = useRouter();
  const online = useOnline();
  const s = useSync();
  if (!s.ativo) return null;
  const texto = textoDoIndicador(s.resumo, online, s.sincronizando);
  const atencao = s.resumo.atencao > 0;
  return (
    <Pressable
      onPress={() => r.push("/professor/pendentes" as never)}
      accessibilityRole="button"
      accessibilityLabel={`Sincronização: ${texto}. Abrir pendentes`}
      accessibilityLiveRegion="polite"
      style={(e: EstadoPressable) => [alvoMinimo, { justifyContent: "center", paddingHorizontal: espaco.md, borderRadius: raio.md, borderWidth: 1, borderColor: t.sobrePrincipal, opacity: e.pressed ? 0.7 : 1, backgroundColor: atencao ? t.sobrePrincipal : "transparent" }, e.focused && { ...anelFoco(t), outlineColor: t.sobrePrincipal }]}
    >
      <Texto variante="rotulo" cor={atencao ? "principalTexto" : "sobrePrincipal"} numberOfLines={1}>{texto}</Texto>
    </Pressable>
  );
}
