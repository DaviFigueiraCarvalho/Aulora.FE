import { useEffect, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { mensagemDeErro } from "@/api/client";
import { biometriaDisponivel, bloqueioAtivo, definirBloqueio } from "@/auth/biometria";
import { perfisDe } from "@/auth/permissoes";
import { CLIENTE_WEB } from "@/auth/plataforma";
import { gestor, useUsuario } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { espaco } from "@/theme/tokens";
import { Botao, Chave, Dialogo, Texto, useToast } from "@/ui";
import { caminho, ROTULO_PERFIL } from "./navegacao";

/** Conta: trocar de perfil (quando há mais de um), bloqueio por biometria, sair e sair de todos os dispositivos. */
export function MenuConta({ aberto, onFechar }: { aberto: boolean; onFechar: () => void }) {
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

  const executar = async (f: () => Promise<void>) => {
    setOcupado(true);
    try { await f(); onFechar(); } catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(false); }
  };
  return (
    <Dialogo aberto={aberto} titulo={u.nome ?? "Conta"} onFechar={onFechar} acoes={<Botao rotulo="Fechar" variante="fantasma" onPress={onFechar} />}>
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
        <Botao rotulo="Segurança da conta" variante="secundario" onPress={() => { onFechar(); r.push("/seguranca" as never); }} />
        <View style={{ gap: espaco.sm }}>
          <Botao rotulo="Sair" variante="secundario" carregando={ocupado} onPress={() => void executar(() => gestor.sair())} />
          <Botao rotulo="Sair de todos os dispositivos" variante="destrutivo" carregando={ocupado}
            descricao="Encerra a sessão neste e em todos os outros aparelhos" onPress={() => void executar(() => gestor.sairDeTodos())} />
          {!CLIENTE_WEB && codigo ? <Botao rotulo="Trocar de escola" variante="fantasma" onPress={() => void executar(async () => { await gestor.sair(); await esquecer(); })} /> : null}
          {__DEV__ ? <Botao rotulo="Protótipos (dev)" variante="fantasma" onPress={() => { onFechar(); r.push("/prototipo"); }} /> : null}
        </View>
      </View>
    </Dialogo>
  );
}
