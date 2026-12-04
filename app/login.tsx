import { useRef, useState, type ComponentRef } from "react";
import { TextInput } from "react-native";
import { useRouter } from "expo-router";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { CLIENTE_WEB, nomeDoDispositivo } from "@/auth/plataforma";
import { gestor, useSessao } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { recursoAtivo } from "@/seguranca/regras";
import { Entrada } from "@/shell/Entrada";
import { Botao, Campo, EstadoErro, Texto } from "@/ui";

export default function Login() {
  const { codigo, features, esquecer } = useEscola();
  const sessao = useSessao();
  const r = useRouter();
  const [pedirCodigo, setPedirCodigo] = useState(false);
  const recuperacao = recursoAtivo(features, "recuperacaoSenha");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [doisFatores, setDoisFatores] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const senhaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const pronto = usuario.trim() !== "" && senha !== "" && (!pedirCodigo || doisFatores.trim() !== "");

  async function entrar() {
    if (!pronto || enviando) return;
    setEnviando(true); setErro(null);
    try {
      await gestor.entrar({
        username: usuario.trim(), password: senha, escola: codigo, dispositivo: nomeDoDispositivo(),
        codigoDoisFatores: pedirCodigo ? doisFatores.trim() || null : null,
      });
    } catch (e) {
      if (e instanceof ErroApi && e.codigo === "dois-fatores-requerido") { setPedirCodigo(true); setErro(null); }
      else { setErro(mensagemDeErro(e)); setSenha(""); setDoisFatores(""); }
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
      {pedirCodigo && recursoAtivo(features, "doisFatores") ? (
        <Campo rotulo="Código de verificação" ajuda="Seis dígitos do aplicativo autenticador, ou um código de recuperação." value={doisFatores} onChangeText={setDoisFatores}
          keyboardType="number-pad" autoComplete="one-time-code" textContentType="oneTimeCode" autoFocus editable={!enviando} onSubmitEditing={() => void entrar()} />
      ) : null}
      <Botao rotulo={pedirCodigo ? "Verificar e entrar" : "Entrar"} carregando={enviando} desabilitado={!pronto} onPress={() => void entrar()} />
      {recuperacao ? (
        <Botao rotulo="Esqueci minha senha" variante="fantasma" onPress={() => r.push("/recuperar-senha" as never)} />
      ) : (
        <Texto variante="legenda" cor="textoSuave">Esqueceu a senha? Procure a direção da escola para criar uma nova. Se você é da direção, fale com o suporte do Aulora.</Texto>
      )}
      {!CLIENTE_WEB && codigo ? <Botao rotulo="Trocar de escola" variante="fantasma" onPress={() => void esquecer()} /> : null}
    </Entrada>
  );
}
