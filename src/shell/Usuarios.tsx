import { useEffect, useState } from "react";
import { View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { auditoriaDeUsuario, redefinirSenhaDeUsuario, type RegistroAuditoria, type Usuario } from "@/api/seguranca";
import { SENHA_MINIMA } from "@/seguranca/regras";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoErro, Texto, useToast } from "@/ui";

const quando = (iso?: string) => (iso ? new Date(iso).toLocaleString("pt-BR") : "");

/** Montado só com um alvo (e `key` = id): o estado nasce limpo a cada pessoa. */
export function Redefinir({ usuario, onFechar }: { usuario: Usuario; onFechar: () => void }) {
  const toast = useToast();
  const [senha, setSenha] = useState("");
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [historico, setHistorico] = useState<RegistroAuditoria[] | null>(null);
  const id = usuario.id;

  useEffect(() => {
    if (id == null) return;
    const ac = new AbortController();
    auditoriaDeUsuario(id, ac.signal).then((r) => setHistorico((r.items ?? []).filter((x) => x.acao === "SenhaRedefinida" && x.entidadeId === String(id)))).catch(() => setHistorico([]));
    return () => ac.abort();
  }, [id]);

  const pronto = senha.length >= SENHA_MINIMA && motivo.trim().length > 0;
  async function enviar() {
    if (!usuario.id || !pronto || enviando) return;
    setEnviando(true); setErro(null);
    try {
      await redefinirSenhaDeUsuario(usuario.id, senha, motivo.trim());
      setSenha(""); setMotivo(""); // a senha provisória nunca fica na tela depois de entregue
      toast("Senha redefinida. Entregue a provisória à pessoa; ela troca no primeiro acesso.", "sucesso");
      onFechar();
    } catch (e) { setErro(mensagemDeErro(e)); setSenha(""); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={`Redefinir senha de ${usuario.nome ?? ""}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Redefinir senha" variante="destrutivo" carregando={enviando} desabilitado={!pronto} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto cor="textoSuave">Confirme a identidade da pessoa antes. Todas as sessões dela serão encerradas.</Texto>
        {erro ? <EstadoErro titulo="Não foi possível redefinir" mensagem={erro} /> : null}
        <Campo rotulo="Senha provisória" ajuda={`Pelo menos ${SENHA_MINIMA} caracteres. Não será mostrada de novo.`} value={senha} onChangeText={setSenha} secureTextEntry autoCapitalize="none" autoComplete="off" editable={!enviando} />
        <Campo rotulo="Motivo" obrigatorio ajuda="Fica registrado na auditoria." value={motivo} onChangeText={setMotivo} editable={!enviando} />
        {historico?.length ? (
          <View style={{ gap: espaco.xs }}>
            <Texto variante="rotulo" cor="textoSuave">Redefinições anteriores</Texto>
            {historico.slice(0, 3).map((h) => <Texto key={h.id} variante="legenda">{quando(h.ocorridoEmUtc)} por {h.usuarioNome}: {h.motivo}</Texto>)}
          </View>
        ) : null}
      </View>
    </Dialogo>
  );
}
