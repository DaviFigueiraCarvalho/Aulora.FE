import { useEffect, useState } from "react";
import { View } from "react-native";
import { useOnline } from "@/offline/useOnline";
import { sincronizar } from "@/offline/motor";
import { textoDaUltimaSync, textoDoIndicador } from "@/offline/regras";
import { useSync } from "@/offline/useSync";
import { espaco } from "@/theme/tokens";
import { Botao, Texto } from "@/ui";

/** Bloco da conta do professor: quando sincronizou pela última vez e botão para sincronizar agora. */
export function Sincronizacao() {
  const s = useSync();
  const online = useOnline();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setAgora(Date.now()), 30_000); return () => clearInterval(i); }, []);
  if (!s.ativo) return null;
  return (
    <View style={{ gap: espaco.sm }} accessibilityLiveRegion="polite">
      <Texto variante="rotulo" cor="textoSuave">Sincronização</Texto>
      <Texto>Última vez: {textoDaUltimaSync(s.ultimaSync, agora)}</Texto>
      <Texto cor="textoSuave">{textoDoIndicador(s.resumo, online, s.sincronizando)}</Texto>
      {s.erro ? <Texto variante="legenda" cor="erro">{s.erro}</Texto> : null}
      <Botao rotulo="Sincronizar agora" variante="secundario" carregando={s.sincronizando} desabilitado={!online} onPress={() => void sincronizar()} />
    </View>
  );
}
