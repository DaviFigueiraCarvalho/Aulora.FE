import { ActivityIndicator, Pressable, Text } from "react-native";
import { espaco, raio, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Icone, type NomeIcone } from "./Icone";
import { alvoMinimo, anelFoco, type EstadoPressable } from "./estado";

import { coresDoBotao, type VarianteBotao } from "./cores";

export type { VarianteBotao };
export { coresDoBotao };

export interface BotaoProps {
  rotulo: string;
  onPress?: () => void;
  variante?: VarianteBotao;
  carregando?: boolean;
  desabilitado?: boolean;
  /** Descrição para leitor de tela quando o rótulo visível não basta. */
  descricao?: string;
  icone?: NomeIcone;
}

export function Botao({ rotulo, onPress, variante = "primario", carregando, desabilitado, descricao, icone }: BotaoProps) {
  const t = useTema();
  const inativo = !!desabilitado || !!carregando;
  return (
    <Pressable
      onPress={inativo ? undefined : onPress}
      accessibilityRole="button"
      accessibilityLabel={descricao ?? rotulo}
      accessibilityState={{ disabled: inativo, busy: !!carregando }}
      style={(s: EstadoPressable) => {
        const c = coresDoBotao(t, variante, { ...s, desabilitado });
        return [
          alvoMinimo,
          { alignItems: "center", justifyContent: "center", flexDirection: "row", gap: espaco.sm, paddingHorizontal: espaco.lg, paddingVertical: espaco.sm,
            borderRadius: raio.md, borderWidth: 1, backgroundColor: c.fundo, borderColor: c.borda, alignSelf: "flex-start" } as const,
          s.focused && anelFoco(t),
        ];
      }}
    >
      {(s: EstadoPressable) => {
        const c = coresDoBotao(t, variante, { ...s, desabilitado });
        return (
          <>
            {carregando ? <ActivityIndicator size="small" color={c.texto} /> : icone ? <Icone name={icone} size={20} color={c.texto} /> : null}
            <Text style={[tipografia.corpoForte, { color: c.texto }]}>{rotulo}</Text>
          </>
        );
      }}
    </Pressable>
  );
}
