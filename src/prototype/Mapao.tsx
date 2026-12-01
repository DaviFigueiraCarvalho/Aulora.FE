// PROTÓTIPO DESCARTÁVEL (Fase 1): mapão com dados fixos. Substituído na Fase 6 por ui/grade + features/mapao.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance,
} from "react-native";
import { Link } from "expo-router";
import { ALVO_MIN, espaco, fonte, raio, type Tokens } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import {
  FREQUENCIA_MINIMA, MEDIA_MINIMA, formatarNota, frequencia, lerFalta, lerNota, limiteFaltas, media,
} from "./calculo";
import {
  ALUNOS, AULAS_NO_PERIODO, AVALIACOES, DISCIPLINAS, PERIODOS, TURMAS, gerarLinhas, type Linha, type Selecao,
} from "./dados";

const COL_FALTAS = AVALIACOES.length; // índice da coluna editável de faltas
const W_MIN = 72;
const W_MEDIA = 76;
const W_FALTAS = 68;
const W_FREQ = 76;
const ALTURA = 52;
const agora = () => globalThis.performance?.now() ?? Date.now();

interface Ativa { r: number; c: number }
type Estilos = ReturnType<typeof criarEstilos>;

export function Mapao() {
  const t = useTema();
  const e = useMemo(() => criarEstilos(t), [t]);
  const { width } = useWindowDimensions();
  const largo = width >= 720;
  const wNome = largo ? 210 : 136;
  // Em janela larga as colunas se esticam para ocupar a largura; no celular rolam na horizontal.
  const wCel = Math.max(W_MIN, Math.floor((width - wNome - W_MEDIA - W_FALTAS - W_FREQ) / AVALIACOES.length));
  const W_TOTAL = AVALIACOES.length * wCel + W_MEDIA + W_FALTAS + W_FREQ;

  const t0 = useRef(agora());
  const [montagemMs, setMontagemMs] = useState<number | null>(null);

  const [sel, setSel] = useState<Selecao>({ turma: 0, disciplina: 0, periodo: 0 });
  const chave = `${sel.turma}.${sel.disciplina}.${sel.periodo}`;
  const [edicoes, setEdicoes] = useState<Record<string, Linha[]>>({});
  const linhas = useMemo(() => edicoes[chave] ?? gerarLinhas(sel), [edicoes, chave, sel]);
  const [ativa, setAtiva] = useState<Ativa | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);

  const cabecalho = useRef<ScrollViewInstance>(null);
  const linhasRef = useRef(linhas);
  useEffect(() => {
    linhasRef.current = linhas;
  }, [linhas]);

  const trocar = (parcial: Partial<Selecao>) => {
    setAtiva(null);
    setAviso(null);
    setSel((s) => ({ ...s, ...parcial }));
  };

  const confirmar = useCallback(
    (r: number, c: number, texto: string, avancar: boolean, porBlur: boolean): boolean => {
      const atual = linhasRef.current;
      const linha = atual[r]!;
      const nome = ALUNOS[r]!;
      let nova: Linha;
      if (c === COL_FALTAS) {
        const v = lerFalta(texto, AULAS_NO_PERIODO);
        if (v === undefined) {
          setAviso(`Faltas de ${nome}: use um número de 0 a ${AULAS_NO_PERIODO}.`);
          if (porBlur) setAtiva(null);
          return false;
        }
        nova = { ...linha, faltas: v };
      } else {
        const v = lerNota(texto);
        if (v === undefined) {
          setAviso(`Nota de ${nome}: use um valor de 0 a 10, como 7,5.`);
          if (porBlur) setAtiva(null);
          return false;
        }
        const notas = linha.notas.slice();
        notas[c] = v;
        nova = { ...linha, notas };
      }
      setAviso(null);
      const copia = atual.slice();
      copia[r] = nova;
      setEdicoes((p) => ({ ...p, [chave]: copia }));
      setAtiva(avancar && r + 1 < copia.length ? { r: r + 1, c } : null);
      return true;
    },
    [chave],
  );

  const abrir = useCallback((r: number, c: number) => setAtiva({ r, c }), []);

  const abaixo = linhas.filter((l) => {
    const m = media(l.notas);
    return m !== null && m < MEDIA_MINIMA;
  }).length;
  const muitasFaltas = linhas.filter((l) => l.faltas > limiteFaltas(AULAS_NO_PERIODO)).length;

  return (
    <View style={e.tela}>
      <View style={e.faixaProto} accessibilityRole="alert">
        <Text style={e.faixaProtoTxt}>
          Protótipo descartável · dados fixos · nada é salvo
        </Text>
      </View>

      <View style={e.topo}>
        {largo ? (
          <Text style={e.titulo} accessibilityRole="header">
            Mapão · {TURMAS[sel.turma]} · {DISCIPLINAS[sel.disciplina]}
          </Text>
        ) : null}
        <ScrollView horizontal={!largo} showsHorizontalScrollIndicator={false} contentContainerStyle={e.grupos}>
          <Grupo e={e} rotulo="Turma" itens={TURMAS} valor={sel.turma} onEscolher={(i) => trocar({ turma: i })} />
          <Grupo e={e} rotulo="Disciplina" itens={DISCIPLINAS} valor={sel.disciplina} onEscolher={(i) => trocar({ disciplina: i })} />
          <Grupo e={e} rotulo="Período" itens={PERIODOS} valor={sel.periodo} onEscolher={(i) => trocar({ periodo: i })} />
        </ScrollView>
      </View>

      <View style={e.resumo}>
        <Text style={e.resumoTxt}>
          {ALUNOS.length} alunos · {abaixo} abaixo da média ({formatarNota(MEDIA_MINIMA)}) · {muitasFaltas} com faltas acima de{" "}
          {limiteFaltas(AULAS_NO_PERIODO)} (frequência mínima {FREQUENCIA_MINIMA}%)
        </Text>
        {aviso ? (
          <Text style={e.erroTxt} accessibilityRole="alert" accessibilityLiveRegion="polite">
            {aviso}
          </Text>
        ) : (
          largo ? <Text style={e.dica}>Toque numa nota ou nas faltas para editar. Enter passa ao aluno de baixo.</Text> : null
        )}
      </View>

      <View style={e.grade} onLayout={() => setMontagemMs((v) => v ?? Math.round(agora() - t0.current))}>
        {/* Cabeçalho: fica parado na vertical; acompanha a rolagem horizontal do corpo. */}
        <View style={e.linhaCab}>
          <View style={[e.cantoNome, { width: wNome }]}>
            <Text style={e.cabTxt}>Aluno</Text>
          </View>
          <ScrollView ref={cabecalho} horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={e.fluxo}>
            <View style={{ flexDirection: "row", width: W_TOTAL }}>
              {AVALIACOES.map((a) => (
                <View key={a} style={[e.cabCel, { width: wCel }]}>
                  <Text style={e.cabTxt} numberOfLines={2}>{a}</Text>
                </View>
              ))}
              <View style={[e.cabCel, { width: W_MEDIA }]}><Text style={e.cabTxt}>Média</Text></View>
              <View style={[e.cabCel, { width: W_FALTAS }]}><Text style={e.cabTxt}>Faltas</Text></View>
              <View style={[e.cabCel, { width: W_FREQ }]}><Text style={e.cabTxt}>Freq.</Text></View>
            </View>
          </ScrollView>
        </View>

        <ScrollView style={e.fluxo} keyboardShouldPersistTaps="handled" testID="mapao-vertical">
          <View style={e.corpo}>
            <View style={{ width: wNome }}>
              {linhas.map((l, r) => (
                <NomeAluno key={ALUNOS[r]} e={e} nome={ALUNOS[r]!} linha={l} />
              ))}
            </View>
            <ScrollView
              horizontal
              style={e.fluxo}
              scrollEventThrottle={16}
              keyboardShouldPersistTaps="handled"
              onScroll={(ev) => cabecalho.current?.scrollTo({ x: ev.nativeEvent.contentOffset.x, animated: false })}
              testID="mapao-horizontal"
            >
              <View style={{ width: W_TOTAL }}>
                {linhas.map((l, r) => (
                  <LinhaNotas
                    key={ALUNOS[r]}
                    e={e}
                    t={t}
                    r={r}
                    wCel={wCel}
                    linha={l}
                    colAtiva={ativa && ativa.r === r ? ativa.c : -1}
                    onAbrir={abrir}
                    onConfirmar={confirmar}
                  />
                ))}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      </View>

      <View style={e.rodape}>
        <Text style={e.rodapeTxt}>
          {ALUNOS.length} × {AVALIACOES.length} células · montagem {montagemMs ?? "…"} ms
        </Text>
        <Link href="/prototipo-sqlite" style={e.link} accessibilityRole="link">
          Teste do banco local
        </Link>
      </View>
    </View>
  );
}

function Grupo({
  e, rotulo, itens, valor, onEscolher,
}: { e: Estilos; rotulo: string; itens: readonly string[]; valor: number; onEscolher: (i: number) => void }) {
  return (
    <View style={e.grupo} accessibilityRole="radiogroup" accessibilityLabel={rotulo}>
      <Text style={e.grupoRot}>{rotulo}</Text>
      <View style={e.chips}>
        {itens.map((n, i) => (
          <Pressable
            key={n}
            onPress={() => onEscolher(i)}
            accessibilityRole="radio"
            accessibilityState={{ selected: i === valor }}
            style={({ pressed }) => [e.chip, i === valor && e.chipAtivo, pressed && e.chipPressed]}
          >
            <Text style={[e.chipTxt, i === valor && e.chipTxtAtivo]}>{n}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const NomeAluno = memo(function NomeAluno({ e, nome, linha }: { e: Estilos; nome: string; linha: Linha }) {
  const m = media(linha.notas);
  const mediaBaixa = m !== null && m < MEDIA_MINIMA;
  const faltou = linha.faltas > limiteFaltas(AULAS_NO_PERIODO);
  // O motivo aparece em texto (não só em cor) para não depender de visão de cor.
  const motivo = [mediaBaixa && "abaixo da média", faltou && "faltas demais"].filter(Boolean).join(" · ");
  return (
    <View style={[e.celNome, (mediaBaixa || faltou) && e.celNomeAlerta]}>
      <Text style={e.nome} numberOfLines={1}>{nome}</Text>
      {motivo ? <Text style={e.motivo} numberOfLines={1}>{motivo}</Text> : null}
    </View>
  );
});

const LinhaNotas = memo(function LinhaNotas({
  e, t, r, wCel, linha, colAtiva, onAbrir, onConfirmar,
}: {
  e: Estilos; t: Tokens; r: number; wCel: number; linha: Linha; colAtiva: number;
  onAbrir: (r: number, c: number) => void;
  onConfirmar: (r: number, c: number, texto: string, avancar: boolean, porBlur: boolean) => boolean;
}) {
  const m = media(linha.notas);
  const baixa = m !== null && m < MEDIA_MINIMA;
  const freq = frequencia(linha.faltas, AULAS_NO_PERIODO);
  const faltou = linha.faltas > limiteFaltas(AULAS_NO_PERIODO);
  return (
    <View style={[e.linha, (baixa || faltou) && e.linhaAlerta]}>
      {AVALIACOES.map((a, c) => (
        <Celula
          key={a} e={e} t={t} r={r} c={c} largura={wCel}
          rotulo={`${ALUNOS[r]}, ${a}`}
          valor={formatarNota(linha.notas[c] ?? null)}
          editando={colAtiva === c}
          teclado="decimal-pad"
          onAbrir={onAbrir} onConfirmar={onConfirmar}
        />
      ))}
      <View style={[e.cel, { width: W_MEDIA }]}>
        <Text style={[e.num, baixa && e.numAlerta]}>{m === null ? "–" : `${baixa ? "▼ " : ""}${formatarNota(m)}`}</Text>
      </View>
      <Celula
        e={e} t={t} r={r} c={COL_FALTAS} largura={W_FALTAS} rotulo={`${ALUNOS[r]}, faltas`}
        valor={String(linha.faltas)} editando={colAtiva === COL_FALTAS} teclado="number-pad"
        alerta={faltou} onAbrir={onAbrir} onConfirmar={onConfirmar}
      />
      <View style={[e.cel, { width: W_FREQ }]}>
        <Text style={[e.num, faltou && e.numAlerta]}>{faltou ? "▼ " : ""}{String(freq).replace(".", ",")}%</Text>
      </View>
    </View>
  );
});

function Celula({
  e, t, r, c, largura, rotulo, valor, editando, teclado, alerta, onAbrir, onConfirmar,
}: {
  e: Estilos; t: Tokens; r: number; c: number; largura: number; rotulo: string; valor: string;
  editando: boolean; teclado: "decimal-pad" | "number-pad"; alerta?: boolean;
  onAbrir: (r: number, c: number) => void;
  onConfirmar: (r: number, c: number, texto: string, avancar: boolean, porBlur: boolean) => boolean;
}) {
  if (!editando) {
    return (
      <Pressable
        onPress={() => onAbrir(r, c)}
        accessibilityRole="button"
        accessibilityLabel={`${rotulo}: ${valor || "vazio"}. Toque para editar`}
        style={({ pressed }) => [e.cel, e.celBotao, { width: largura }, pressed && e.celPressed]}
      >
        <Text style={[e.num, alerta && e.numAlerta]}>{valor || "·"}</Text>
      </Pressable>
    );
  }
  return (
    <View style={[e.cel, { width: largura }]}>
      <Entrada e={e} t={t} valor={valor} rotulo={rotulo} teclado={teclado} onConfirmar={(txt, avancar, blur) => onConfirmar(r, c, txt, avancar, blur)} />
    </View>
  );
}

// Montada só na célula ativa: o estado do texto nasce do valor atual, sem efeito de sincronização.
function Entrada({
  e, t, valor, rotulo, teclado, onConfirmar,
}: {
  e: Estilos; t: Tokens; valor: string; rotulo: string; teclado: "decimal-pad" | "number-pad";
  onConfirmar: (texto: string, avancar: boolean, porBlur: boolean) => boolean;
}) {
  const [texto, setTexto] = useState(valor);
  const encerrada = useRef(false);
  return (
    <TextInput
      autoFocus
      selectTextOnFocus
      value={texto}
      onChangeText={setTexto}
      keyboardType={teclado}
      returnKeyType="next"
      accessibilityLabel={rotulo}
      placeholderTextColor={t.textoSuave}
      style={e.entrada}
      onSubmitEditing={() => {
        if (onConfirmar(texto, true, false)) encerrada.current = true;
      }}
      onBlur={() => {
        if (!encerrada.current) onConfirmar(texto, false, true);
      }}
    />
  );
}

function criarEstilos(t: Tokens) {
  return StyleSheet.create({
    tela: { flex: 1, backgroundColor: t.fundo },
    faixaProto: { backgroundColor: t.avisoSuave, paddingHorizontal: espaco.lg, paddingVertical: espaco.sm },
    faixaProtoTxt: { color: t.aviso, fontSize: fonte.pequena, fontWeight: "600" },
    topo: { backgroundColor: t.principal, paddingHorizontal: espaco.lg, paddingTop: espaco.md, paddingBottom: espaco.md, gap: espaco.sm },
    titulo: { color: t.sobrePrincipal, fontSize: fonte.titulo, fontWeight: "700" },
    grupos: { flexDirection: "row", flexWrap: "wrap", columnGap: espaco.xl, rowGap: espaco.sm },
    grupo: { gap: espaco.xs },
    grupoRot: { color: t.sobrePrincipal, fontSize: fonte.pequena, opacity: 0.85 },
    chips: { flexDirection: "row", gap: espaco.xs },
    chip: {
      minHeight: ALVO_MIN, minWidth: ALVO_MIN, paddingHorizontal: espaco.md, justifyContent: "center", alignItems: "center",
      borderRadius: raio.sm, borderWidth: 1, borderColor: t.sobrePrincipal,
    },
    chipAtivo: { backgroundColor: t.destaque, borderColor: t.destaque },
    chipPressed: { opacity: 0.8 },
    chipTxt: { color: t.sobrePrincipal, fontSize: fonte.corpo },
    chipTxtAtivo: { color: t.sobreDestaque, fontWeight: "700" },
    resumo: { paddingHorizontal: espaco.lg, paddingVertical: espaco.sm, gap: 2 },
    resumoTxt: { color: t.texto, fontSize: fonte.pequena + 1 },
    dica: { color: t.textoSuave, fontSize: fonte.pequena },
    erroTxt: { color: t.erro, fontSize: fonte.pequena + 1, fontWeight: "600" },
    grade: { flex: 1, borderTopWidth: 1, borderColor: t.borda, backgroundColor: t.superficie },
    fluxo: { flex: 1 },
    linhaCab: { flexDirection: "row", backgroundColor: t.superficieAlt, borderBottomWidth: 1, borderColor: t.borda, height: ALTURA },
    cantoNome: { justifyContent: "center", paddingHorizontal: espaco.md, borderRightWidth: 1, borderColor: t.borda },
    cabCel: { height: ALTURA, justifyContent: "center", alignItems: "center", paddingHorizontal: 2 },
    cabTxt: { color: t.texto, fontSize: fonte.pequena, fontWeight: "700", textAlign: "center" },
    corpo: { flexDirection: "row" },
    celNome: {
      height: ALTURA, justifyContent: "center", paddingHorizontal: espaco.md, borderRightWidth: 1, borderBottomWidth: 1,
      borderColor: t.borda, backgroundColor: t.superficie,
    },
    celNomeAlerta: { backgroundColor: t.superficieAlt },
    nome: { color: t.texto, fontSize: fonte.corpo },
    motivo: { color: t.erro, fontSize: fonte.pequena, fontWeight: "600" },
    linha: { flexDirection: "row", height: ALTURA, borderBottomWidth: 1, borderColor: t.borda },
    linhaAlerta: { backgroundColor: t.superficieAlt },
    cel: { height: ALTURA, justifyContent: "center", alignItems: "center" },
    celBotao: { borderRightWidth: 1, borderColor: t.borda },
    celPressed: { backgroundColor: t.principalSuave },
    num: { color: t.texto, fontSize: fonte.corpo, fontVariant: ["tabular-nums"] },
    numAlerta: { color: t.erro, fontWeight: "700" },
    entrada: {
      width: "100%", height: "100%", textAlign: "center", color: t.texto, fontSize: fonte.corpo,
      borderWidth: 2, borderColor: t.foco, backgroundColor: t.superficie, fontVariant: ["tabular-nums"],
    },
    rodape: {
      flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: espaco.lg,
      minHeight: ALVO_MIN, borderTopWidth: 1, borderColor: t.borda, backgroundColor: t.superficie,
    },
    rodapeTxt: { color: t.textoSuave, fontSize: fonte.pequena },
    link: { color: t.principal, fontSize: fonte.pequena + 1, textDecorationLine: "underline", paddingVertical: espaco.sm },
  });
}
