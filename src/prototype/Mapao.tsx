// PROTÓTIPO DESCARTÁVEL (Fase 1): mapão com dados fixos. Substituído na Fase 6 por ui/grade + features/mapao.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions, type ScrollViewInstance,
} from "react-native";
import { Link } from "expo-router";
import { ALVO_MIN, espaco, fonte, type Tokens } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { SmartSelect, fetchDeLista, type SmartSelectOption } from "@/ui/SmartSelect";
import { fetchDaApi } from "@/ui/fetchDaApi";
import { comOffline } from "@/ui/selectOffline";
import { sqliteStore } from "@/ui/sqliteStore";
import {
  FREQUENCIA_MINIMA, MEDIA_MINIMA, formatarNota, frequencia, lerFalta, lerNota, limiteFaltas, mediaFinal,
} from "./calculo";
import {
  ALUNOS, AULAS_NO_PERIODO, AVALIACOES, DISCIPLINAS, PERIODOS, TURMAS, gerarLinhas, type Linha, type Selecao,
} from "./dados";

const COL_MEDIA = AVALIACOES.length; // colunas editáveis depois das atividades: média direta e faltas
const COL_FALTAS = COL_MEDIA + 1;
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
  const [esc, setEsc] = useState({
    turma: { id: 0, name: TURMAS[0] } as SmartSelectOption,
    disciplina: { id: 0, name: DISCIPLINAS[0] } as SmartSelectOption,
  });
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
      } else if (c === COL_MEDIA) {
        const v = lerNota(texto);
        if (v === undefined) {
          setAviso(`Média de ${nome}: use um valor de 0 a 10, como 7,5.`);
          if (porBlur) setAtiva(null);
          return false;
        }
        nova = { ...linha, mediaDireta: v };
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
    const m = mediaFinal(l.notas, l.mediaDireta);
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
            Mapão · {esc.turma.name} · {esc.disciplina.name}
          </Text>
        ) : null}
        <View style={e.grupos}>
          <Combo
            t={t} rotulo="Turma" itens={TURMAS} escolhido={esc.turma}
            api={{ chave: "turmas", caminho: "/api/v1/turmas", mapear: (x: { id: number; nomeExibido: string }) => ({ id: x.id, name: x.nomeExibido }) }}
            onEscolher={(o) => { setEsc((p) => ({ ...p, turma: o })); trocar({ turma: indiceDe(o, TURMAS) }); }}
          />
          <Combo
            t={t} rotulo="Disciplina" itens={DISCIPLINAS} escolhido={esc.disciplina}
            api={{ chave: "disciplinas", caminho: "/api/v1/disciplinas", mapear: (x: { id: number; nome: string }) => ({ id: x.id, name: x.nome }) }}
            onEscolher={(o) => { setEsc((p) => ({ ...p, disciplina: o })); trocar({ disciplina: indiceDe(o, DISCIPLINAS) }); }}
          />
          <Combo
            t={t} rotulo="Período" itens={PERIODOS} escolhido={{ id: sel.periodo, name: PERIODOS[sel.periodo]! }}
            onEscolher={(o) => trocar({ periodo: Number(o.id) })}
          />
        </View>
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
          largo ? <Text style={e.dica}>Toque numa nota, na média ou nas faltas para editar. A média pode ser lançada direto; apague-a para voltar ao cálculo. Enter passa ao aluno de baixo.</Text> : null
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
        <Link href="/diario" style={e.link} accessibilityRole="link">
          Diário
        </Link>
        <Link href="/prototipo-sqlite" style={e.link} accessibilityRole="link">
          Teste do banco local
        </Link>
      </View>
    </View>
  );
}

/** Índice que o protótipo usa para gerar dados fixos: o da lista fixa, ou derivado do id quando vem da API. */
const indiceDe = (o: SmartSelectOption, fixos: readonly string[]) => {
  const i = fixos.indexOf(o.name);
  return i >= 0 ? i : Math.abs(Number(o.id) || 0) % fixos.length;
};

interface ApiLista { chave: string; caminho: string; mapear: (x: never) => SmartSelectOption }

/** Com `api`: busca na API, guarda no SQLite e, sem rede e sem cache, cai na lista fixa do protótipo. */
function Combo({
  t, rotulo, itens, escolhido, onEscolher, api,
}: {
  t: Tokens; rotulo: string; itens: readonly string[]; escolhido: SmartSelectOption;
  onEscolher: (o: SmartSelectOption) => void; api?: ApiLista;
}) {
  const fetchItems = useMemo(() => {
    const fixa = fetchDeLista(itens);
    if (!api) return fixa;
    const viaApi = comOffline(api.chave, fetchDaApi(api), sqliteStore);
    return async (page: number, query: string) => {
      try { return await viaApi(page, query); } catch { return fixa(page, query); }
    };
  }, [itens, api?.chave, api?.caminho]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SmartSelect
      label={rotulo}
      corRotulo={t.sobrePrincipal}
      selectedId={escolhido.id}
      selectedItem={escolhido}
      searchable={itens.length > 5 || !!api}
      fetchItems={fetchItems}
      onSelect={(_, o) => onEscolher(o)}
    />
  );
}

const NomeAluno = memo(function NomeAluno({ e, nome, linha }: { e: Estilos; nome: string; linha: Linha }) {
  const m = mediaFinal(linha.notas, linha.mediaDireta);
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
  const m = mediaFinal(linha.notas, linha.mediaDireta);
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
      <Celula
        e={e} t={t} r={r} c={COL_MEDIA} largura={W_MEDIA}
        rotulo={`${ALUNOS[r]}, média${linha.mediaDireta !== null ? " lançada direto" : ""}`}
        valor={m === null ? "" : `${baixa ? "▼ " : ""}${formatarNota(m)}`}
        valorEdicao={formatarNota(linha.mediaDireta)} sub={linha.mediaDireta !== null ? "direta" : undefined}
        vazio="–" editando={colAtiva === COL_MEDIA} teclado="decimal-pad" alerta={baixa}
        onAbrir={onAbrir} onConfirmar={onConfirmar}
      />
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
  e, t, r, c, largura, rotulo, valor, valorEdicao, sub, vazio = "·", editando, teclado, alerta, onAbrir, onConfirmar,
}: {
  e: Estilos; t: Tokens; r: number; c: number; largura: number; rotulo: string; valor: string;
  valorEdicao?: string; sub?: string; vazio?: string;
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
        <Text style={[e.num, alerta && e.numAlerta]}>{valor || vazio}</Text>
        {sub ? <Text style={e.sub}>{sub}</Text> : null}
      </Pressable>
    );
  }
  return (
    <View style={[e.cel, { width: largura }]}>
      <Entrada e={e} t={t} valor={valorEdicao ?? valor} rotulo={rotulo} teclado={teclado} onConfirmar={(txt, avancar, blur) => onConfirmar(r, c, txt, avancar, blur)} />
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
    topo: { backgroundColor: t.principal, paddingHorizontal: espaco.xl, paddingVertical: espaco.xl, gap: espaco.lg },
    titulo: { color: t.sobrePrincipal, fontSize: fonte.titulo, fontWeight: "700" },
    grupos: { flexDirection: "row", flexWrap: "wrap", columnGap: espaco.lg, rowGap: espaco.lg },
    resumo: { paddingHorizontal: espaco.xl, paddingVertical: espaco.lg, gap: espaco.sm },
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
    sub: { color: t.textoSuave, fontSize: fonte.pequena - 2 },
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
    link: { color: t.principalTexto, fontSize: fonte.pequena + 1, textDecorationLine: "underline", paddingVertical: espaco.sm },
  });
}
