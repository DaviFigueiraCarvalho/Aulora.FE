import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { mensagemDeErro } from "@/api/client";
import { biometriaDisponivel, bloqueioAtivo, definirBloqueio } from "@/auth/biometria";
import { perfisDe } from "@/auth/permissoes";
import { gestor, useUsuario } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { lerEstado, sincronizar } from "@/offline/motor";
import { resumir } from "@/offline/regras";
import { espaco } from "@/theme/tokens";
import { Botao, Chave, ConfirmDialog, Dialogo, Texto, useToast } from "@/ui";
import { caminho, ROTULO_PERFIL } from "./navegacao";
import { Sincronizacao } from "./Sincronizacao";

/** Conta: trocar de perfil (quando há mais de um), bloqueio por biometria, sair e sair de todos os dispositivos. */
/** `sairDireto`: não mostra o menu; ao abrir, já encerra a sessão (com o aviso de lançamentos não enviados, se houver). */
export function MenuConta({ aberto, onFechar, sairDireto }: { aberto: boolean; onFechar: () => void; sairDireto?: boolean }) {
  const u = useUsuario();
  const r = useRouter();
  const toast = useToast();
  const { codigo, esquecer } = useEscola();
  const [ocupado, setOcupado] = useState(false);
  const [bio, setBio] = useState<{ disponivel: boolean; ativo: boolean }>({ disponivel: false, ativo: false });
  useEffect(() => {
    if (aberto) void Promise.all([biometriaDisponivel(), bloqueioAtivo()]).then(([disponivel, ativo]) => setBio({ disponivel, ativo }));
  }, [aberto]);
  const perfis = perfisDe(u.funcoes);
  const [risco, setRisco] = useState<number | null>(null);
  const [confirmaTodos, setConfirmaTodos] = useState(false);
  const saida = useRef<(() => Promise<void>) | null>(null);
  /** Sair apaga o aparelho. Antes, tenta enviar; se ainda restar lançamento, a pessoa decide com os olhos abertos. */
  const sairCom = async (f: () => Promise<void>) => {
    setOcupado(true);
    try {
      if (lerEstado().ativo) await sincronizar();
      const restam = resumir(lerEstado().itens.filter((i) => !i.remoto)).total;
      if (restam > 0) { saida.current = f; onFechar(); setRisco(restam); return; }
      await f(); onFechar();
    } catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(false); }
  };

  useEffect(() => { if (aberto && sairDireto) void Promise.resolve().then(() => sairCom(() => gestor.sair())); }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps
  const executar = async (f: () => Promise<void>) => {
    setOcupado(true);
    try { await f(); onFechar(); } catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(false); }
  };
  return (
    <>
    <Dialogo aberto={aberto && !sairDireto} titulo={u.nome ?? "Conta"} onFechar={onFechar} acoes={<Botao rotulo="Fechar" variante="fantasma" onPress={onFechar} />}>
      <View style={{ gap: espaco.lg }}>
        {perfis.length > 1 ? (
          <View style={{ gap: espaco.sm }}>
            <Texto variante="rotulo" cor="textoSuave">Entrar como</Texto>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
              {perfis.map((p) => <Botao key={p} rotulo={ROTULO_PERFIL[p]} variante="secundario" onPress={() => { onFechar(); r.replace(caminho(p) as never); }} />)}
            </View>
          </View>
        ) : null}
        {bio.disponivel ? (
          <Chave rotulo="Bloquear com biometria" ajuda="Pede digital ou rosto ao reabrir o app. Não substitui o login." valor={bio.ativo}
            onChange={(v) => void definirBloqueio(v).then(() => setBio((b) => ({ ...b, ativo: v })))} />
        ) : null}
        <Sincronizacao />
        <Botao rotulo="Segurança da conta" variante="secundario" onPress={() => { onFechar(); r.push("/seguranca" as never); }} />
        <View style={{ gap: espaco.sm }}>
          <Botao rotulo="Sair" variante="secundario" carregando={ocupado} onPress={() => void sairCom(() => gestor.sair())} />
          <Botao rotulo="Sair de todos os dispositivos" variante="destrutivo" carregando={ocupado}
            descricao="Encerra a sessão neste e em todos os outros aparelhos" onPress={() => { onFechar(); setConfirmaTodos(true); }} />
          {codigo ? <Botao rotulo="Trocar de escola" variante="fantasma" onPress={() => void sairCom(async () => { await gestor.sair(); await esquecer(); })} /> : null}
        </View>
      </View>
    </Dialogo>
    <ConfirmDialog aberto={confirmaTodos} titulo="Sair de todos os dispositivos?" rotuloConfirmar="Sair de todos"
      mensagem="Sua sessão será encerrada neste e em todos os outros aparelhos. Será preciso entrar de novo em cada um."
      onCancelar={() => setConfirmaTodos(false)}
      onConfirmar={() => { setConfirmaTodos(false); void sairCom(() => gestor.sairDeTodos()); }} />
    <ConfirmDialog aberto={risco !== null} titulo="Há lançamentos que não foram enviados" rotuloConfirmar="Sair e apagar"
      mensagem={`${risco} ${risco === 1 ? "lançamento ainda não chegou" : "lançamentos ainda não chegaram"} ao servidor. Se você sair agora, ${risco === 1 ? "ele será apagado" : "eles serão apagados"} deste aparelho. Conecte-se à internet e sincronize antes, se puder.`}
      onCancelar={() => setRisco(null)}
      onConfirmar={() => { const f = saida.current; setRisco(null); if (f) void executar(f); }} />
    </>
  );
}
