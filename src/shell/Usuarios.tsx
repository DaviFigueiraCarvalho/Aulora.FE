import { useCallback, useEffect, useState } from "react";
import { View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { auditoriaDeUsuario, listarUsuarios, redefinirSenhaDeUsuario, type RegistroAuditoria, type Usuario } from "@/api/seguranca";
import { SENHA_MINIMA } from "@/seguranca/regras";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Carregando, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto, useToast } from "@/ui";

const quando = (iso?: string) => (iso ? new Date(iso).toLocaleString("pt-BR") : "");

/** Montado só com um alvo (e `key` = id): o estado nasce limpo a cada pessoa. */
function Redefinir({ usuario, onFechar }: { usuario: Usuario; onFechar: () => void }) {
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

/** Direção: lista de usuários da escola e reset administrativo de senha (motivo obrigatório, auditado). */
export function Usuarios() {
  useTelaSensivel();
  const [q, setQ] = useState("");
  const [lista, setLista] = useState<Usuario[] | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [alvo, setAlvo] = useState<Usuario | null>(null);
  const [n, setN] = useState(0);
  const carregar = useCallback(() => setN((x) => x + 1), []);

  useEffect(() => {
    const ac = new AbortController();
    const espera = setTimeout(() => {
      setErro(null);
      listarUsuarios(q.trim(), ac.signal).then((r) => setLista(r.items ?? [])).catch((e) => { if (!ac.signal.aborted) setErro(mensagemDeErro(e)); });
    }, q ? 300 : 0);
    return () => { clearTimeout(espera); ac.abort(); };
  }, [q, n]);

  return (
    <Tela>
      <Texto variante="titulo">Usuários</Texto>
      <Campo rotulo="Buscar por nome ou usuário" value={q} onChangeText={setQ} autoCapitalize="none" />
      {erro ? <EstadoErro mensagem={erro} onTentar={carregar} /> : lista === null ? <Carregando rotulo="Carregando usuários" /> : lista.length === 0 ? <EstadoVazio titulo="Nenhum usuário encontrado" /> : (
        lista.map((u) => (
          <Superficie key={u.id}>
            <Texto variante="corpoForte">{u.nome}</Texto>
            <Texto cor="textoSuave">{u.username}{u.isActive === false ? " · desativado" : ""}</Texto>
            <View style={{ flexDirection: "row" }}>
              <Botao rotulo="Redefinir senha" variante="secundario" descricao={`Redefinir senha de ${u.nome}`} desabilitado={u.isActive === false} onPress={() => setAlvo(u)} />
            </View>
          </Superficie>
        ))
      )}
      {alvo ? <Redefinir key={alvo.id} usuario={alvo} onFechar={() => setAlvo(null)} /> : null}
    </Tela>
  );
}
