import { useId, useState, type ComponentRef, type Ref } from "react";
import { TextInput, View, type TextInputProps } from "react-native";
import { ALVO_MIN, espaco, raio, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "./Texto";

export interface CampoProps extends Omit<TextInputProps, "style" | "accessibilityLabel"> {
  rotulo: string;
  /** Mensagem de erro: aparece em texto (nunca só em cor) e é anunciada pelo leitor de tela. */
  erro?: string | null;
  ajuda?: string;
  obrigatorio?: boolean;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

export function Campo({ rotulo, erro, ajuda, obrigatorio, editable = true, ref, ...resto }: CampoProps) {
  const t = useTema();
  const id = useId();
  const [foco, setFoco] = useState(false);
  const borda = erro ? t.erro : foco ? t.foco : t.borda;
  return (
    <View style={{ gap: espaco.xs }}>
      <Texto variante="rotulo" nativeID={`${id}-r`}>{rotulo}{obrigatorio ? " *" : ""}</Texto>
      <TextInput
        ref={ref}
        {...resto}
        editable={editable}
        accessibilityLabel={rotulo}
        accessibilityHint={ajuda}
        accessibilityState={{ disabled: !editable }}
        aria-invalid={!!erro}
        placeholderTextColor={t.textoSuave}
        onFocus={(e) => { setFoco(true); resto.onFocus?.(e); }}
        onBlur={(e) => { setFoco(false); resto.onBlur?.(e); }}
        style={[
          tipografia.corpo,
          { minHeight: ALVO_MIN, paddingHorizontal: espaco.md, paddingVertical: espaco.sm, borderRadius: raio.md,
            borderWidth: foco || erro ? 2 : 1, borderColor: borda, color: t.texto,
            backgroundColor: editable ? t.superficie : t.desabilitado },
        ]}
      />
      {erro ? (
        <Texto variante="legenda" cor="erro" accessibilityRole="alert" accessibilityLiveRegion="polite">{erro}</Texto>
      ) : ajuda ? (
        <Texto variante="legenda" cor="textoSuave">{ajuda}</Texto>
      ) : null}
    </View>
  );
}
