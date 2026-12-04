import { memo, useRef, useState } from "react";
import { Pressable, TextInput, View, type KeyboardTypeOptions } from "react-native";
import { ALVO_MIN, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "../Texto";
import { anelFoco, type EstadoPressable } from "../estado";

export interface CelulaEditavelProps {
  largura: number;
  altura: number;
  valor: string;
  /** Texto lido pelo leitor de tela: "Alice, Av1: 7,2. Toque para editar". */
  rotulo: string;
  editando: boolean;
  teclado?: KeyboardTypeOptions;
  alerta?: boolean;
  /** Texto exibido quando o valor é vazio. */
  vazio?: string;
  somenteLeitura?: boolean;
  onAbrir: () => void;
  /** Devolve `true` se aceitou. `avancar` = Enter (passa ao próximo); `porBlur` = perdeu o foco. */
  onConfirmar: (texto: string, avancar: boolean, porBlur: boolean) => boolean;
  /** Teclado de planilha (web): setas e Tab confirmam e pedem o deslocamento (linhas, colunas). */
  onNavegar?: (dLinha: number, dColuna: number) => void;
}

/** Mostra o valor; um toque abre o campo. Só a célula ativa monta um TextInput (centenas de inputs pesam no nativo). */
export const CelulaEditavel = memo(function CelulaEditavel(p: CelulaEditavelProps) {
  const t = useTema();
  const caixa = { width: p.largura, height: p.altura, justifyContent: "center", alignItems: "center", borderRightWidth: 1, borderColor: t.borda } as const;
  if (p.somenteLeitura) {
    return <View style={caixa}><Texto cor={p.alerta ? "erro" : "texto"}>{p.valor || p.vazio || ""}</Texto></View>;
  }
  if (!p.editando) {
    return (
      <Pressable
        onPress={p.onAbrir}
        accessibilityRole="button"
        accessibilityLabel={`${p.rotulo}: ${p.valor || "vazio"}. Toque para editar`}
        style={(s: EstadoPressable) => [caixa, { minHeight: ALVO_MIN }, s.pressed && { backgroundColor: t.principalSuave }, s.hovered && { backgroundColor: t.superficieAlt }, s.focused && anelFoco(t)]}
      >
        <Texto cor={p.alerta ? "erro" : "texto"}>{p.valor || p.vazio || "·"}</Texto>
      </Pressable>
    );
  }
  return <View style={caixa}><Entrada {...p} /></View>;
});

// Montada só na célula ativa: o estado do texto nasce do valor atual, sem efeito de sincronização.
const TECLAS: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

function Entrada({ valor, rotulo, teclado = "decimal-pad", onConfirmar, onNavegar }: CelulaEditavelProps) {
  const t = useTema();
  const [texto, setTexto] = useState(valor);
  const encerrada = useRef(false);
  return (
    <TextInput
      autoFocus
      selectTextOnFocus
      value={texto}
      onChangeText={setTexto}
      keyboardType={teclado}
      returnKeyType="next"
      accessibilityLabel={rotulo}
      style={[tipografia.corpo, { width: "100%", height: "100%", textAlign: "center", color: t.texto, borderWidth: 2, borderColor: t.foco, backgroundColor: t.superficie }]}
      onSubmitEditing={() => { if (onConfirmar(texto, true, false)) encerrada.current = true; }}
      onKeyPress={(e) => {
        if (!onNavegar) return;
        const k = e.nativeEvent.key;
        const d = k === "Tab" ? ([0, (e.nativeEvent as { shiftKey?: boolean }).shiftKey ? -1 : 1] as [number, number]) : TECLAS[k];
        if (!d) return;
        e.preventDefault();
        if (onConfirmar(texto, false, false)) { encerrada.current = true; onNavegar(d[0], d[1]); }
      }}
      onBlur={() => { if (!encerrada.current) onConfirmar(texto, false, true); }}
    />
  );
}
