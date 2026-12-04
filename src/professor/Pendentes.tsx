import { Pressable, View } from "react-native";
import { useRouter } from "expo-router";
import { listarAulas } from "@/api/professor";
import { Estado, useCarga } from "@/secretaria/comum";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { EstadoVazio, Superficie, Tela, Texto } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { AvisoSemRede } from "./comum";
import { LancamentosLocais } from "./LancamentosLocais";
import { useNomesDeTurma, irParaChamada } from "./Hoje";
import { horaCurta, isoLocal } from "./regras";

const DIAS = 30;

/** Aulas dos últimos 30 dias sem chamada. */
export function Pendentes() {
  const t = useTema();
  const r = useRouter();
  const hoje = new Date();
  const de = new Date(hoje); de.setDate(de.getDate() - DIAS);
  const { dados, erro, recarregar } = useCarga((s) => listarAulas({ de: isoLocal(de), ate: isoLocal(hoje) }, s), [isoLocal(hoje)]);
  const pend = (dados?.items ?? []).filter((a) => !a.chamadaFeita).sort((a, b) => `${b.data}${b.horario}`.localeCompare(`${a.data}${a.horario}`));
  const nomeDa = useNomesDeTurma(dados ? pend : null);
  return (
    <Tela>
      <View style={{ gap: espaco.xs }}>
        <Texto variante="titulo">Pendentes</Texto>
        <Texto cor="textoSuave">Lançamentos que aguardam envio e aulas dos últimos {DIAS} dias sem chamada.</Texto>
      </View>
      <AvisoSemRede />
      <LancamentosLocais />
      <View style={{ gap: espaco.xs, marginTop: espaco.md }}><Texto variante="subtitulo">Aulas sem chamada</Texto></View>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando pendências" />
      {dados && !erro ? (pend.length === 0 ? <Superficie><EstadoVazio titulo="Nada pendente" descricao="Todas as suas aulas recentes têm chamada." /></Superficie> : (
        <Superficie semPadding>
          {pend.map((a, i) => (
            <Pressable key={a.id} onPress={() => irParaChamada(r, a, nomeDa(a.turmaId))} accessibilityRole="button" accessibilityLabel={`Fazer a chamada de ${nomeDa(a.turmaId)}, ${a.data}`}
              style={(s: EstadoPressable) => [{ flexDirection: "row", alignItems: "center", gap: espaco.md, minHeight: 56, paddingHorizontal: espaco.lg, borderTopWidth: i ? 1 : 0, borderColor: t.borda }, s.hovered && { backgroundColor: t.superficieAlt }, s.focused && anelFoco(t)]}>
              <View style={{ flex: 1 }}><Texto variante="corpoForte">{nomeDa(a.turmaId)}</Texto><Texto variante="legenda" cor="textoSuave">{a.data?.split("-").reverse().join("/")} · {horaCurta(a.horario)}</Texto></View>
              <Texto variante="rotulo" cor="principalTexto">Fazer chamada</Texto>
            </Pressable>
          ))}
        </Superficie>
      ))
      : null}
    </Tela>
  );
}
