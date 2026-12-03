// PROTÓTIPO DESCARTÁVEL: conteúdo ministrado, presença dia a dia e diário de classe. Dados fixos.
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Link } from "expo-router";
import { espaco, fonte, type Tokens } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { SmartSelect, fetchDeLista, type SmartSelectOption } from "@/ui/SmartSelect";
import { ALUNOS, DISCIPLINAS, PERIODOS, TURMAS } from "./dados";
import { faltasDe, formatarData, formatarDiaSemana, gerarAulas, novaAula, type Aula, type Presenca } from "./dadosDiario";

const VISOES = ["Conteúdo ministrado", "Presença dia a dia", "Diário de classe"] as const;
const opcao = (itens: readonly string[], i: number): SmartSelectOption => ({ id: i, name: itens[i]! });
const W_NOME = 170;
const W_DIA = 52;
const ALTURA = 44;
const PROXIMA: Record<Presenca, Presenca> = { P: "F", F: "J", J: "P" };
const ROTULO: Record<Presenca, string> = { P: "Presente", F: "Falta", J: "Falta justificada" };

export function Diario() {
  const t = useTema();
  const e = useMemo(() => criarEstilos(t), [t]);
  const [turma, setTurma] = useState(0);
  const [disc, setDisc] = useState(0);
  const [periodo, setPeriodo] = useState(0);
  const [visao, setVisao] = useState(0);
  const chave = `${turma}.${disc}.${periodo}`;
  const [edicoes, setEdicoes] = useState<Record<string, Aula[]>>({});
  const aulas = useMemo(() => edicoes[chave] ?? gerarAulas({ turma, disciplina: disc, periodo }), [edicoes, chave, turma, disc, periodo]);
  const alterar = (i: number, f: (a: Aula) => Aula) =>
    setEdicoes((p) => ({ ...p, [chave]: aulas.map((a, k) => (k === i ? f(a) : a)) }));
  const [criada, setCriada] = useState<string | null>(null);
  // Aula nova nasce com todos presentes; o professor só marca quem faltou.
  const criarAula = () => {
    const nova = novaAula(aulas, ALUNOS.length);
    setEdicoes((p) => ({ ...p, [chave]: [...aulas, nova] }));
    setCriada(`Aula ${aulas.length + 1} criada para ${formatarDiaSemana(nova.data)} ${formatarData(nova.data)}: todos presentes. Marque só quem faltou na presença dia a dia.`);
  };
  const editarConteudo = (i: number, conteudo: string) => alterar(i, (a) => ({ ...a, conteudo }));
  // Toque na célula alterna Presente → Falta → Justificada → Presente.
  const alternar = (i: number, r: number) =>
    alterar(i, (a) => ({ ...a, presencas: a.presencas.map((x, k) => (k === r ? PROXIMA[x] : x)) }));

  const combo = (rotulo: string, itens: readonly string[], valor: number, mudar: (i: number) => void) => (
    <SmartSelect
      label={rotulo} corRotulo={t.sobrePrincipal} selectedId={valor} selectedItem={opcao(itens, valor)}
      searchable={false} fetchItems={fetchDeLista(itens)} onSelect={(id) => mudar(Number(id))}
    />
  );

  return (
    <View style={e.tela}>
      <View style={e.faixaProto} accessibilityRole="alert">
        <Text style={e.faixaProtoTxt}>Protótipo descartável · dados fixos · nada é salvo</Text>
      </View>
      <View style={e.topo}>
        <View style={e.grupos}>
          {combo("Visão", VISOES, visao, setVisao)}
          {combo("Turma", TURMAS, turma, setTurma)}
          {combo("Disciplina", DISCIPLINAS, disc, setDisc)}
          {combo("Período", PERIODOS, periodo, setPeriodo)}
        </View>
      </View>
      <View style={e.barra}>
        <Pressable onPress={criarAula} accessibilityRole="button" style={({ pressed }) => [e.botao, pressed && { backgroundColor: t.principalPressed }]}>
          <Text style={e.botaoTxt}>+ Nova aula</Text>
        </Pressable>
        {criada ? <Text style={e.sub} accessibilityRole="alert" accessibilityLiveRegion="polite">{criada}</Text> : null}
      </View>
      {visao === 0 ? <Conteudo e={e} aulas={aulas} onConteudo={editarConteudo} /> : visao === 1 ? <Presenca_ e={e} t={t} aulas={aulas} onAlternar={alternar} /> : <DiarioClasse e={e} aulas={aulas} onConteudo={editarConteudo} />}
      <View style={e.rodape}>
        <Text style={e.rodapeTxt}>{aulas.length} aulas · {ALUNOS.length} alunos{visao === 1 ? " · toque na célula: presente → falta → justificada" : ""}</Text>
        <Link href="/prototipo" style={e.link} accessibilityRole="link">Mapão</Link>
      </View>
    </View>
  );
}

type EditaConteudo = (i: number, conteudo: string) => void;

function CampoConteudo({ e, aula, i, onConteudo }: { e: Estilos; aula: Aula; i: number; onConteudo: EditaConteudo }) {
  return (
    <TextInput
      value={aula.conteudo} onChangeText={(v) => onConteudo(i, v)} multiline placeholder="Conteúdo da aula"
      accessibilityLabel={`Conteúdo da aula de ${formatarData(aula.data)}`} style={e.campo}
    />
  );
}

function Conteudo({ e, aulas, onConteudo }: { e: Estilos; aulas: Aula[]; onConteudo: EditaConteudo }) {
  return (
    <ScrollView style={e.fluxo}>
      {aulas.map((a, i) => (
        <View key={i} style={e.itemLinha}>
          <Text style={e.data}>{formatarDiaSemana(a.data)} {formatarData(a.data)}</Text>
          <View style={{ flex: 1 }}><CampoConteudo e={e} aula={a} i={i} onConteudo={onConteudo} /></View>
        </View>
      ))}
    </ScrollView>
  );
}

function Presenca_({ e, t, aulas, onAlternar }: { e: Estilos; t: Tokens; aulas: Aula[]; onAlternar: (i: number, r: number) => void }) {
  return (
    <ScrollView style={e.fluxo}>
      <View style={{ flexDirection: "row" }}>
        <View style={{ width: W_NOME }}>
          <View style={[e.celNome, e.cab]}><Text style={e.cabTxt}>Aluno</Text></View>
          {ALUNOS.map((n) => (<View key={n} style={e.celNome}><Text style={e.texto} numberOfLines={1}>{n}</Text></View>))}
        </View>
        <ScrollView horizontal style={e.fluxo}>
          <View>
            <View style={[e.linha, e.cab]}>
              {aulas.map((a, i) => (
                <View key={i} style={e.celDia}>
                  <Text style={e.cabTxt}>{formatarData(a.data)}</Text>
                  <Text style={e.sub}>{formatarDiaSemana(a.data)}</Text>
                </View>
              ))}
              <View style={[e.celDia, { width: 64 }]}><Text style={e.cabTxt}>Faltas</Text></View>
            </View>
            {ALUNOS.map((n, r) => (
              <View key={n} style={e.linha}>
                {aulas.map((a, i) => {
                  const p = a.presencas[r]!;
                  return (
                    <Pressable
                      key={i} style={({ pressed }) => [e.celDia, pressed && { backgroundColor: t.principalSuave }]}
                      onPress={() => onAlternar(i, r)} accessibilityRole="button"
                      accessibilityLabel={`${n}, ${formatarData(a.data)}: ${ROTULO[p]}. Toque para alternar`}
                    >
                      <Text style={[e.num, p === "F" && e.falta, p === "J" && { color: t.aviso, fontWeight: "700" }]}>{p === "P" ? "·" : p}</Text>
                    </Pressable>
                  );
                })}
                <View style={[e.celDia, { width: 64 }]}><Text style={e.num}>{faltasDe(aulas, r)}</Text></View>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </ScrollView>
  );
}

function DiarioClasse({ e, aulas, onConteudo }: { e: Estilos; aulas: Aula[]; onConteudo: EditaConteudo }) {
  return (
    <ScrollView style={e.fluxo} contentContainerStyle={e.cartoes}>
      {aulas.map((a, i) => {
        const aus = ALUNOS.filter((_, r) => a.presencas[r] === "F");
        const jus = ALUNOS.filter((_, r) => a.presencas[r] === "J");
        const pres = ALUNOS.length - aus.length - jus.length;
        return (
          <View key={i} style={e.cartao}>
            <View style={e.cartaoTopo}>
              <Text style={e.data}>Aula {i + 1} · {formatarDiaSemana(a.data)} {formatarData(a.data)}</Text>
              <Text style={e.sub}>{pres}/{ALUNOS.length} presentes</Text>
            </View>
            <Text style={e.rotulo}>Conteúdo</Text>
            <CampoConteudo e={e} aula={a} i={i} onConteudo={onConteudo} />
            <Text style={e.rotulo}>Ausentes (altere na presença dia a dia)</Text>
            <Text style={e.texto}>{aus.length ? aus.join(", ") : "Nenhum"}</Text>
            {jus.length ? (<><Text style={e.rotulo}>Justificadas</Text><Text style={e.texto}>{jus.join(", ")}</Text></>) : null}
          </View>
        );
      })}
    </ScrollView>
  );
}

type Estilos = ReturnType<typeof criarEstilos>;
function criarEstilos(t: Tokens) {
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: t.fundo },
    faixaProto: { backgroundColor: t.avisoSuave, paddingHorizontal: espaco.lg, paddingVertical: espaco.sm },
    faixaProtoTxt: { color: t.aviso, fontSize: fonte.pequena, fontWeight: "600" },
    topo: { backgroundColor: t.principal, paddingHorizontal: espaco.xl, paddingVertical: espaco.xl },
    grupos: { flexDirection: "row", flexWrap: "wrap", columnGap: espaco.lg, rowGap: espaco.lg },
    fluxo: { flex: 1 },
    itemLinha: { flexDirection: "row", gap: espaco.lg, paddingHorizontal: espaco.xl, paddingVertical: espaco.md, borderBottomWidth: 1, borderColor: t.borda, backgroundColor: t.superficie },
    data: { color: t.texto, fontSize: fonte.corpo, fontWeight: "700", minWidth: 96 },
    texto: { color: t.texto, fontSize: fonte.corpo },
    campo: { color: t.texto, fontSize: fonte.corpo, borderWidth: 1, borderColor: t.borda, backgroundColor: t.superficie, paddingHorizontal: espaco.md, paddingVertical: espaco.sm, minHeight: 44 },
    barra: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: espaco.lg, paddingHorizontal: espaco.xl, paddingVertical: espaco.md },
    botao: { backgroundColor: t.principal, minHeight: 44, paddingHorizontal: espaco.lg, justifyContent: "center" },
    botaoTxt: { color: t.sobrePrincipal, fontSize: fonte.corpo, fontWeight: "700" },
    sub: { color: t.textoSuave, fontSize: fonte.pequena },
    rotulo: { color: t.textoSuave, fontSize: fonte.pequena, fontWeight: "700", marginTop: espaco.sm },
    cab: { backgroundColor: t.superficieAlt },
    cabTxt: { color: t.texto, fontSize: fonte.pequena, fontWeight: "700", textAlign: "center" },
    celNome: { height: ALTURA, justifyContent: "center", paddingHorizontal: espaco.md, borderBottomWidth: 1, borderRightWidth: 1, borderColor: t.borda, backgroundColor: t.superficie },
    linha: { flexDirection: "row", height: ALTURA, borderBottomWidth: 1, borderColor: t.borda, backgroundColor: t.superficie },
    celDia: { width: W_DIA, height: ALTURA, justifyContent: "center", alignItems: "center" },
    num: { color: t.textoSuave, fontSize: fonte.corpo },
    falta: { color: t.erro, fontWeight: "700" },
    cartoes: { padding: espaco.xl, gap: espaco.lg },
    cartao: { backgroundColor: t.superficie, borderWidth: 1, borderColor: t.borda, padding: espaco.lg, gap: espaco.xs },
    cartaoTopo: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
    rodape: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: espaco.lg, minHeight: 44, borderTopWidth: 1, borderColor: t.borda, backgroundColor: t.superficie },
    rodapeTxt: { color: t.textoSuave, fontSize: fonte.pequena },
    link: { color: t.principal, fontSize: fonte.pequena + 1, textDecorationLine: "underline", paddingVertical: espaco.sm },
  });
}
