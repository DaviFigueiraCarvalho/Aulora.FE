import { useState } from "react";
import { useRouter } from "expo-router";
import { mensagemDeErro } from "@/api/client";
import { recuperarSenha } from "@/api/seguranca";
import { useEscola } from "@/escola/EscolaProvider";
import { Entrada } from "@/shell/Entrada";
import { Botao, Campo, EstadoErro, Texto } from "@/ui";

/** Resposta sempre igual: nunca diz se o e-mail existe. Só acessível com o recurso ligado (guarda em `_layout`). */
export default function RecuperarSenha() {
  const { codigo } = useEscola();
  const r = useRouter();
  const [email, setEmail] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    if (!email.trim() || enviando) return;
    setEnviando(true); setErro(null);
    try { await recuperarSenha(email.trim(), codigo); setEnviado(true); }
    catch (e) { setErro(mensagemDeErro(e)); } finally { setEnviando(false); }
  }
  return (
    <Entrada titulo="Esqueci minha senha">
      {enviado ? (
        <>
          <Texto>Se esse e-mail estiver cadastrado, enviamos um link para criar uma nova senha. Confira também a caixa de spam.</Texto>
          <Botao rotulo="Voltar para o login" onPress={() => r.replace("/login" as never)} />
        </>
      ) : (
        <>
          <Texto cor="textoSuave">Informe o e-mail da sua conta. Vamos enviar um link para criar uma nova senha.</Texto>
          {erro ? <EstadoErro titulo="Não foi possível enviar" mensagem={erro} /> : null}
          <Campo rotulo="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress"
            returnKeyType="go" onSubmitEditing={() => void enviar()} editable={!enviando} />
          <Botao rotulo="Enviar link" carregando={enviando} desabilitado={!email.trim()} onPress={() => void enviar()} />
          <Botao rotulo="Voltar" variante="fantasma" onPress={() => r.replace("/login" as never)} />
        </>
      )}
    </Entrada>
  );
}
