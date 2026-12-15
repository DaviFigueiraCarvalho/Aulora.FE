import type { ReactNode } from "react";
import { Modal, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, type VarianteBotao } from "./Botao";
import { Texto } from "./Texto";

export interface DialogoProps {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children?: ReactNode;
  /** Ações à direita, da menos para a mais importante. */
  acoes?: ReactNode;
}

/** Diálogo modal: só para o que exige decisão ou foco protegido. Botão voltar do Android e toque no véu fecham. */
export function Dialogo({ aberto, titulo, onFechar, children, acoes }: DialogoProps) {
  const t = useTema();
  const { width, height } = useWindowDimensions();
  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={onFechar} statusBarTranslucent>
      <Pressable onPress={onFechar} accessibilityLabel="Fechar" style={{ flex: 1, backgroundColor: t.veu, alignItems: "center", justifyContent: "center", padding: espaco.lg }}>
        <Pressable
          onPress={() => {}}
          accessibilityViewIsModal
          accessibilityLabel={titulo}
          style={{ width: Math.min(width - espaco.lg * 2, 440), maxHeight: height - espaco.lg * 2, backgroundColor: t.superficie, borderRadius: raio.lg, padding: espaco.xl, gap: espaco.lg, boxShadow: t.elevacao.modal }}
        >
          <Texto variante="subtitulo" accessibilityRole="header">{titulo}</Texto>
          {/* Conteúdo longo rola; título e ações ficam sempre visíveis. */}
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: espaco.lg }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
          {acoes ? <View style={{ flexDirection: "row", justifyContent: "flex-end", flexWrap: "wrap", gap: espaco.sm }}>{acoes}</View> : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

/** Confirmação de ação irreversível: o botão diz o que vai acontecer ("Fechar período"), nunca "OK". */
export function ConfirmDialog({
  aberto, titulo, mensagem, rotuloConfirmar, onConfirmar, onCancelar, variante = "destrutivo", carregando,
}: {
  aberto: boolean; titulo: string; mensagem: string; rotuloConfirmar: string;
  onConfirmar: () => void; onCancelar: () => void; variante?: VarianteBotao; carregando?: boolean;
}) {
  return (
    <Dialogo
      aberto={aberto}
      titulo={titulo}
      onFechar={onCancelar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onCancelar} /><Botao rotulo={rotuloConfirmar} variante={variante} onPress={onConfirmar} carregando={carregando} /></>}
    >
      <Texto>{mensagem}</Texto>
    </Dialogo>
  );
}
