import { useState } from "react";
import { View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { confirmarDoisFatores, desativarDoisFatores, iniciarDoisFatores, type DoisFatoresInicio } from "@/api/seguranca";
import { gestor, useUsuario } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { FormSenha } from "@/seguranca/FormSenha";
import { QrCode } from "@/seguranca/QrCode";
import { recursoAtivo } from "@/seguranca/regras";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, EstadoErro, Superficie, Tela, Texto, useToast } from "@/ui";

function TrocarSenha() {
  const toast = useToast();
  const [chave, setChave] = useState(0);
  return (
    <Superficie>
      <Texto variante="subtitulo">Trocar senha</Texto>
      <FormSenha key={chave} modo={{ tipo: "atual" }} aoConcluir={() => { setChave((n) => n + 1); toast("Senha alterada.", "sucesso"); }} />
    </Superficie>
  );
}

type Etapa = { t: "fim" } | { t: "senha" } | { t: "qr"; inicio: DoisFatoresInicio } | { t: "codigos"; codigos: string[] } | { t: "desativar" };

function DoisFatores() {
  const u = useUsuario();
  const toast = useToast();
  const [etapa, setEtapa] = useState<Etapa>({ t: "fim" });
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const ativo = u.doisFatoresAtivo === true;

  async function rodar(f: () => Promise<void>) {
    setOcupado(true); setErro(null);
    try { await f(); } catch (e) { setErro(mensagemDeErro(e)); } finally { setOcupado(false); }
  }
  const voltar = () => { setEtapa({ t: "fim" }); setSenha(""); setCodigo(""); setErro(null); };

  return (
    <Superficie>
      <Texto variante="subtitulo">Verificação em duas etapas</Texto>
      {erro ? <EstadoErro titulo="Não deu certo" mensagem={erro} /> : null}
      {etapa.t === "fim" ? (
        <>
          <Texto cor="textoSuave">{ativo ? "Ativada. Ao entrar, além da senha, você informa um código do aplicativo autenticador." : "Além da senha, pede um código do aplicativo autenticador ao entrar. Protege a conta se a senha vazar."}</Texto>
          <View style={{ flexDirection: "row" }}>
            <Botao rotulo={ativo ? "Desativar" : "Ativar"} variante={ativo ? "secundario" : "primario"} onPress={() => setEtapa({ t: ativo ? "desativar" : "senha" })} />
          </View>
        </>
      ) : null}
      {etapa.t === "senha" ? (
        <>
          <Texto>Confirme sua senha para começar.</Texto>
          <Campo rotulo="Senha atual" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="current-password" editable={!ocupado} />
          <Botao rotulo="Continuar" carregando={ocupado} desabilitado={!senha} onPress={() => void rodar(async () => { const i = await iniciarDoisFatores(senha); setSenha(""); setEtapa({ t: "qr", inicio: i }); })} />
          <Botao rotulo="Cancelar" variante="fantasma" onPress={voltar} />
        </>
      ) : null}
      {etapa.t === "qr" ? (
        <>
          <Texto>1. No aplicativo autenticador, leia o QR code.</Texto>
          {etapa.inicio.otpAuthUri ? <QrCode valor={etapa.inicio.otpAuthUri} /> : null}
          <Texto cor="textoSuave" selectable>Sem câmera? Digite esta chave no aplicativo: {etapa.inicio.segredo}</Texto>
          <Texto>2. Informe o código de seis dígitos que o aplicativo mostra.</Texto>
          <Campo rotulo="Código" value={codigo} onChangeText={setCodigo} keyboardType="number-pad" autoComplete="one-time-code" editable={!ocupado} />
          <Botao rotulo="Ativar" carregando={ocupado} desabilitado={codigo.trim().length < 6}
            onPress={() => void rodar(async () => { const r = await confirmarDoisFatores(codigo.trim()); setCodigo(""); await gestor.recarregarUsuario(); setEtapa({ t: "codigos", codigos: r.codigosDeRecuperacao ?? [] }); })} />
          <Botao rotulo="Cancelar" variante="fantasma" onPress={voltar} />
        </>
      ) : null}
      {etapa.t === "codigos" ? (
        <>
          <Texto variante="corpoForte">Guarde estes códigos de recuperação agora.</Texto>
          <Texto cor="textoSuave">Cada um serve uma vez, se você perder o aplicativo. Eles não aparecem de novo. Anote em papel ou num gerenciador de senhas, nunca num print ou mensagem.</Texto>
          <View style={{ gap: espaco.xs }}>{etapa.codigos.map((c) => <Texto key={c} variante="corpoForte" selectable>{c}</Texto>)}</View>
          <Botao rotulo="Já guardei" onPress={() => { voltar(); toast("Verificação em duas etapas ativada.", "sucesso"); }} />
        </>
      ) : null}
      {etapa.t === "desativar" ? (
        <>
          <Texto>Por segurança, confirme com sua senha e um código atual.</Texto>
          <Campo rotulo="Senha atual" value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="current-password" editable={!ocupado} />
          <Campo rotulo="Código" value={codigo} onChangeText={setCodigo} keyboardType="number-pad" autoComplete="one-time-code" editable={!ocupado} />
          <Botao rotulo="Desativar verificação" variante="destrutivo" carregando={ocupado} desabilitado={!senha || !codigo.trim()}
            onPress={() => void rodar(async () => { await desativarDoisFatores(senha, codigo.trim()); await gestor.recarregarUsuario(); voltar(); toast("Verificação em duas etapas desativada.", "sucesso"); })} />
          <Botao rotulo="Cancelar" variante="fantasma" onPress={voltar} />
        </>
      ) : null}
    </Superficie>
  );
}

/** Segurança da conta: troca de senha sempre; 2FA só com o recurso ativo no servidor. Segredos na tela: sem captura onde possível. */
export default function Seguranca() {
  useTelaSensivel();
  const { features } = useEscola();
  return (
    <Tela>
      <TrocarSenha />
      {recursoAtivo(features, "doisFatores") ? <DoisFatores /> : null}
    </Tela>
  );
}
