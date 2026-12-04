import { useRef, useState, type ComponentRef } from "react";
import { TextInput, View } from "react-native";
import { alterarSenha, redefinirComToken } from "@/api/seguranca";
import { mensagemDeErro } from "@/api/client";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, EstadoErro } from "@/ui";
import { erroDeSenha, SENHA_MINIMA } from "./regras";

type Modo = { tipo: "atual" } | { tipo: "token"; token: string };

/** Nova senha + confirmação. `atual` pede a senha de hoje (troca voluntária ou provisória); `token` vem do link de recuperação. */
export function FormSenha({ modo, aoConcluir }: { modo: Modo; aoConcluir: () => void }) {
  const [atual, setAtual] = useState("");
  const [nova, setNova] = useState("");
  const [conf, setConf] = useState("");
  const [tocou, setTocou] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const novaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confRef = useRef<ComponentRef<typeof TextInput>>(null);
  const invalida = erroDeSenha(nova, conf);
  const pronto = !invalida && (modo.tipo === "token" || atual !== "");

  async function enviar() {
    setTocou(true);
    if (!pronto || enviando) return;
    setEnviando(true); setErro(null);
    try {
      if (modo.tipo === "token") await redefinirComToken(modo.token, nova);
      else await alterarSenha(atual, nova);
      setAtual(""); setNova(""); setConf("");
      aoConcluir();
    } catch (e) { setErro(mensagemDeErro(e)); setNova(""); setConf(""); } finally { setEnviando(false); }
  }
  return (
    <View style={{ gap: espaco.lg }}>
      {erro ? <EstadoErro titulo="Não foi possível salvar" mensagem={erro} /> : null}
      {modo.tipo === "atual" ? (
        <Campo rotulo="Senha atual" value={atual} onChangeText={setAtual} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password"
          returnKeyType="next" onSubmitEditing={() => novaRef.current?.focus()} editable={!enviando} />
      ) : null}
      <Campo ref={novaRef} rotulo="Nova senha" ajuda={`Pelo menos ${SENHA_MINIMA} caracteres. Uma frase longa funciona bem.`} value={nova} onChangeText={setNova} secureTextEntry autoCapitalize="none"
        autoComplete="new-password" textContentType="newPassword" returnKeyType="next" onSubmitEditing={() => confRef.current?.focus()} editable={!enviando} />
      <Campo ref={confRef} rotulo="Repita a nova senha" value={conf} onChangeText={setConf} secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword"
        returnKeyType="go" onSubmitEditing={() => void enviar()} editable={!enviando} erro={tocou ? invalida : null} />
      <Botao rotulo="Salvar nova senha" carregando={enviando} onPress={() => void enviar()} />
    </View>
  );
}
