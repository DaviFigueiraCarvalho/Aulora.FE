import { Pressable, Switch, View } from "react-native";
import { ALVO_MIN, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "./Texto";
import { anelFoco, type EstadoPressable } from "./estado";

interface Base { rotulo: string; valor: boolean; onChange: (v: boolean) => void; desabilitado?: boolean; ajuda?: string }

/** Caixa de seleção. O sinal de marcado é desenhado (duas arestas de um quadrado girado), sem glifo de fonte. */
export function Caixa({ rotulo, valor, onChange, desabilitado, ajuda }: Base) {
  const t = useTema();
  return (
    <Pressable
      onPress={() => onChange(!valor)}
      disabled={desabilitado}
      accessibilityRole="checkbox"
      accessibilityLabel={rotulo}
      accessibilityHint={ajuda}
      accessibilityState={{ checked: valor, disabled: !!desabilitado }}
      style={(s: EstadoPressable) => [
        { minHeight: ALVO_MIN, flexDirection: "row", alignItems: "center", gap: espaco.md, opacity: desabilitado ? 0.55 : 1, borderRadius: raio.sm },
        s.focused && anelFoco(t),
      ]}
    >
      <View
        style={{ width: 24, height: 24, borderRadius: raio.sm, borderWidth: 2, borderColor: valor ? t.principal : t.textoSuave,
          backgroundColor: valor ? t.principal : t.superficie, alignItems: "center", justifyContent: "center" }}
      >
        {valor ? (
          <View style={{ width: 6, height: 11, borderColor: t.sobrePrincipal, borderRightWidth: 2, borderBottomWidth: 2, transform: [{ rotate: "45deg" }, { translateY: -1 }] }} />
        ) : null}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Texto>{rotulo}</Texto>
        {ajuda ? <Texto variante="legenda" cor="textoSuave">{ajuda}</Texto> : null}
      </View>
    </Pressable>
  );
}

/** Chave liga/desliga (RN Switch: nativa em cada plataforma). */
export function Chave({ rotulo, valor, onChange, desabilitado, ajuda }: Base) {
  const t = useTema();
  return (
    <View style={{ minHeight: ALVO_MIN, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: espaco.md }}>
      <View style={{ flexShrink: 1 }}>
        <Texto>{rotulo}</Texto>
        {ajuda ? <Texto variante="legenda" cor="textoSuave">{ajuda}</Texto> : null}
      </View>
      <Switch
        value={valor}
        onValueChange={onChange}
        disabled={desabilitado}
        accessibilityLabel={rotulo}
        trackColor={{ false: t.textoSuave, true: t.principal }}
        thumbColor={valor ? t.sobrePrincipal : t.superficie}
      />
    </View>
  );
}
