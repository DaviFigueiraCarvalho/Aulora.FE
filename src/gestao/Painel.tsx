import { useRouter, type Href } from "expo-router";
import { Pressable, View } from "react-native";
import { painel, type TipoDocumento } from "@/api/gestao";
import { Estado, useAnoLetivo, useCarga, useLargo, SeletorAno, Linha } from "@/secretaria/comum";
import { ALVO_MIN, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Icone, Superficie, Tela, Texto, type NomeIcone } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { caminho } from "@/shell/navegacao";
import { defDoc } from "./regras";

const ICONE: Partial<Record<TipoDocumento, NomeIcone>> = { Boletim: "assessment", Diario: "menu-book" };
const ir = (perfil: "secretaria" | "direcao", tipo: TipoDocumento) => `${caminho(perfil, "documentos")}?tipo=${tipo}` as Href;

function Atalho({ tipo, grande, perfil }: { tipo: TipoDocumento; grande?: boolean; perfil: "secretaria" | "direcao" }) {
  const t = useTema();
  const r = useRouter();
  const d = defDoc(tipo);
  return (
    <Pressable onPress={() => r.push(ir(perfil, tipo))} accessibilityRole="button" accessibilityLabel={`Emitir ${d.rotulo.toLowerCase()}`}
      style={(s: EstadoPressable) => [
        { flexGrow: 1, flexBasis: grande ? 240 : 200, minHeight: grande ? 72 : ALVO_MIN, flexDirection: "row", alignItems: "center", gap: espaco.md, padding: grande ? espaco.lg : espaco.md, borderRadius: raio.md,
          backgroundColor: grande ? (s.pressed ? t.principalPressed : s.hovered ? t.principalHover : t.principal) : s.hovered || s.pressed ? t.superficieAlt : t.superficie, borderWidth: grande ? 0 : 1, borderColor: t.borda },
        s.focused && anelFoco(t),
      ]}>
      {grande ? <Icone name={ICONE[tipo] ?? "description"} size={28} color={t.sobrePrincipal} /> : <Icone name="description" size={20} color={t.principalTexto} />}
      <View style={{ flex: 1 }}>
        <Texto variante={grande ? "subtitulo" : "corpoForte"} cor={grande ? "sobrePrincipal" : "principalTexto"}>{d.rotulo}</Texto>
        {grande ? <Texto variante="legenda" cor="sobrePrincipal">{d.ajuda}</Texto> : null}
      </View>
    </Pressable>
  );
}

/** Painel (secretaria e direção; o servidor libera `/painel` para esses perfis): tarefas frequentes e quadro de alunos, tudo como o servidor devolveu. */
export function PainelSecretaria({ perfil = "secretaria" }: { perfil?: "secretaria" | "direcao" }) {
  const anos = useAnoLetivo();
  const largo = useLargo();
  const { dados, erro, recarregar } = useCarga((s) => painel(anos.ano?.id, s), [anos.ano?.id]);
  const turnos = dados?.turnos ?? [];
  const turmas = dados?.turmas ?? [];
  return (
    <Tela larga>
      <Texto variante="titulo">Painel</Texto>
      <View style={{ gap: espaco.md }}>
        <Texto variante="rotulo" cor="textoSuave">Tarefas do dia a dia</Texto>
        <Linha gap={espaco.md}><Atalho perfil={perfil} tipo="Boletim" grande /><Atalho perfil={perfil} tipo="Diario" grande /></Linha>
        <Linha gap={espaco.sm}><Atalho perfil={perfil} tipo="AtaResultadosFinais" /><Atalho perfil={perfil} tipo="DeclaracaoMatricula" /><Atalho perfil={perfil} tipo="Historico" /><Atalho perfil={perfil} tipo="AtaMatriculados" /></Linha>
      </View>
      <View style={{ gap: espaco.md }}>
        <Linha><View style={{ flexGrow: 1 }}><Texto variante="subtitulo">Alunos por turma</Texto></View>{anos.anos.length > 1 ? <SeletorAno ano={anos.ano} anos={anos.anos} onChange={anos.escolher} /> : null}</Linha>
        <Estado erro={erro ?? anos.erro} carregando={dados === null && !erro} onTentar={erro ? recarregar : anos.recarregar} rotulo="Carregando o quadro de alunos" />
        {dados && !erro ? (
          <View style={{ flexDirection: largo ? "row" : "column", gap: espaco.lg, alignItems: "flex-start" }}>
            <Superficie tom="suave">
              <Texto variante="corpoForte">{dados.totalMatriculados ?? 0} matriculados</Texto>
              <Texto cor="textoSuave">{turnos.map((x) => `${x.turno}: ${x.alunos}`).join(" · ")}</Texto>
            </Superficie>
            <View style={{ flex: 1, alignSelf: "stretch", gap: espaco.sm }}>
              {turmas.length === 0 ? <Texto cor="textoSuave">Nenhuma turma neste ano letivo.</Texto> : turnos.map((tn) => (
                <Superficie key={tn.turno}>
                  <Texto variante="rotulo" cor="textoSuave">{tn.turno}</Texto>
                  {turmas.filter((x) => x.turno === tn.turno).map((x) => (
                    <View key={x.turmaId} style={{ flexDirection: "row", justifyContent: "space-between", gap: espaco.md, minHeight: 32, alignItems: "center" }}>
                      <Texto>{x.nome}</Texto>
                      <Texto cor="textoSuave">{x.alunos}{x.vagas ? ` de ${x.vagas}` : ""}</Texto>
                    </View>
                  ))}
                </Superficie>
              ))}
            </View>
          </View>
        ) : null}
      </View>
    </Tela>
  );
}
