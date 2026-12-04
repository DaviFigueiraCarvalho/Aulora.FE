import { useState } from "react";
import { View } from "react-native";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoErro, Texto } from "@/ui";
import { erroDeEscrita } from "@/professor/comum";

/** Ação que exige justificativa (correção da gestão, desfazer nota, reabrir período). O texto some ao fechar. */
export function DialogoMotivo({ aberto, titulo, explicacao, rotulo, variante = "primario", onFechar, onConfirmar }: {
  aberto: boolean; titulo: string; explicacao: string; rotulo: string; variante?: "primario" | "destrutivo";
  onFechar: () => void; onConfirmar: (motivo: string) => Promise<void>;
}) {
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const fechar = () => { setMotivo(""); setErro(null); onFechar(); };
  const enviar = () => {
    setOcupado(true); setErro(null);
    onConfirmar(motivo.trim()).then(() => setMotivo("")).catch((e) => setErro(erroDeEscrita(e))).finally(() => setOcupado(false));
  };
  return (
    <Dialogo aberto={aberto} titulo={titulo} onFechar={fechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={fechar} /><Botao rotulo={rotulo} variante={variante} desabilitado={motivo.trim().length < 3} carregando={ocupado} onPress={enviar} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto>{explicacao}</Texto>
        <Campo rotulo="Motivo" obrigatorio value={motivo} onChangeText={setMotivo} maxLength={300} ajuda="Fica no histórico com o seu nome." />
        {erro ? <EstadoErro mensagem={erro} /> : null}
      </View>
    </Dialogo>
  );
}
