import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { CLIENTE_WEB, nomeDoDispositivo } from "@/auth/plataforma";
import { gestor, useSessao } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { Entrada } from "@/shell/Entrada";
import { Botao, Campo, EstadoErro } from "@/ui";

export default function Login() {
  const { codigo, features, esquecer } = useEscola();
  const sessao = useSessao();
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [doisFatores, setDoisFatores] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const senhaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const pronto = usuario.trim() !== "" && senha !== "";

  async function entrar() {
    if (!pronto || enviando) return;
    setEnviando(true); setErro(null);
    try {
      await gestor.entrar({
        username: usuario.trim(), password: senha, escola: codigo, dispositivo: nomeDoDispositivo(),
        codigoDoisFatores: doisFatores.trim() || null,
      });
    } catch (e) {
      setErro(mensagemDeErro(e)); setSenha("");
    } finally { setEnviando(false); }
  }
  const aviso = sessao.tipo === "anonima" ? sessao.aviso : undefined;
  return (
    <Entrada titulo="Entrar">
      {aviso && !erro ? <EstadoErro titulo="Sessão encerrada" mensagem={aviso} /> : null}
      {erro ? <EstadoErro titulo="Não foi possível entrar" mensagem={erro} /> : null}
      <Campo rotulo="Usuário" value={usuario} onChangeText={setUsuario} autoCapitalize="none" autoCorrect={false} autoComplete="username" textContentType="username"
        returnKeyType="next" onSubmitEditing={() => senhaRef.current?.focus()} editable={!enviando} />
      <Campo ref={senhaRef} rotulo="Senha" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="current-password" textContentType="password"
        returnKeyType="go" onSubmitEditing={() => void entrar()} editable={!enviando} />
      {features?.doisFatores ? (
        <Campo rotulo="Código do autenticador" ajuda="Só se você ativou a verificação em duas etapas." value={doisFatores} onChangeText={setDoisFatores}
          keyboardType="number-pad" autoComplete="one-time-code" editable={!enviando} />
      ) : null}
      <Botao rotulo="Entrar" carregando={enviando} desabilitado={!pronto} onPress={() => void entrar()} />
      {!CLIENTE_WEB && codigo ? <Botao rotulo="Trocar de escola" variante="fantasma" onPress={() => void esquecer()} /> : null}
    </Entrada>
  );
}
