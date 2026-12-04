import { memo, useCallback, useRef, useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import { breakpoints, espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "@/ui";
import { CelulaEditavel } from "@/ui/grade/CelulaEditavel";
import { ColunaFixa } from "@/ui/grade/ColunaFixa";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { janela, type Cel, type Col, type Linha } from "./regras";

const ALTURA = 56;

export interface GradeMapaoProps {
  tituloLinhas: string;
  colunas: readonly Col[];
  linhas: readonly Linha[];
  /** `linhaId:colunaId` com gravação em andamento: o valor mostrado segue sendo o do servidor. */
  pendentes: ReadonlySet<string>;
  /** Valida e dispara a gravação. `null` = aceitou; texto = erro (a célula fica aberta). */
  onEditar: (linha: Linha, col: Col, texto: string) => string | null;
  onAviso: (mensagem: string) => void;
}

const travada = (l: Linha, c: Col, i: number) => !c.editavel || !!l.celulas[i]?.bloqueio;

/** Mapão: nome fixo, rolagem horizontal, só as linhas visíveis montadas (turma grande), teclado de planilha no web. */
export function GradeMapao({ tituloLinhas, colunas, linhas, pendentes, onEditar, onAviso }: GradeMapaoProps) {
  const t = useTema();
  const janelaLarg = useWindowDimensions().width;
  const [medida, setMedida] = useState(0);
  const wNome = (medida || janelaLarg) >= breakpoints.medio ? 210 : 136;
  const wTotal = colunas.reduce((s, c) => s + c.largura, 0);
  const [ativa, setAtiva] = useState<{ r: number; c: number } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [vista, setVista] = useState({ y: 0, h: 600 });
  const cab = useRef<ScrollViewInstance>(null);
  const corpo = useRef<ScrollViewInstance>(null);
  const temGrupo = colunas.some((c) => c.grupo);
  const cabAltura = temGrupo ? 64 : 52;

  const { de, ate } = janela(vista.y, vista.h, ALTURA, linhas.length);

  const proximaEditavel = useCallback((r: number, c: number, dr: number, dc: number): { r: number; c: number } | null => {
    if (dc !== 0) {
      for (let i = c + dc; i >= 0 && i < colunas.length; i += dc) if (!travada(linhas[r]!, colunas[i]!, i)) return { r, c: i };
      return null;
    }
    for (let i = r + dr; i >= 0 && i < linhas.length; i += dr) if (!travada(linhas[i]!, colunas[c]!, c)) return { r: i, c };
    return null;
  }, [colunas, linhas]);

  const mostrar = useCallback((r: number) => {
    const topo = r * ALTURA;
    if (topo < vista.y) corpo.current?.scrollTo({ y: topo, animated: false });
    else if (topo + ALTURA > vista.y + vista.h) corpo.current?.scrollTo({ y: topo + ALTURA - vista.h, animated: false });
  }, [vista]);

  const confirmar = useCallback((r: number, c: number, texto: string, avancar: boolean, porBlur: boolean) => {
    const linha = linhas[r]; const col = colunas[c];
    if (!linha || !col) return false;
    const erro = onEditar(linha, col, texto);
    if (erro) { setAviso(erro); if (porBlur) setAtiva(null); return false; }
    setAviso(null);
    const prox = avancar ? proximaEditavel(r, c, 1, 0) : null;
    if (prox) mostrar(prox.r);
    setAtiva(prox);
    return true;
  }, [onEditar, linhas, colunas, proximaEditavel, mostrar]);

  const navegar = useCallback((r: number, c: number, dr: number, dc: number) => {
    const prox = proximaEditavel(r, c, dr, dc);
    if (prox) { mostrar(prox.r); setAtiva(prox); }
  }, [proximaEditavel, mostrar]);

  const fatia = linhas.slice(de, ate);
  return (
    <View onLayout={(e) => setMedida(Math.floor(e.nativeEvent.layout.width))} style={{ flex: 1, backgroundColor: t.superficie, borderTopWidth: 1, borderColor: t.borda }}>
      {aviso ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ padding: espaco.sm }}><Texto variante="rotulo" cor="erro">{aviso}</Texto></View> : null}
      <View style={{ flexDirection: "row", height: cabAltura, backgroundColor: t.superficieAlt, borderBottomWidth: 1, borderColor: t.borda }}>
        <View style={{ width: wNome, justifyContent: "center", paddingHorizontal: espaco.md, borderRightWidth: 1, borderColor: t.borda }}>
          <Texto variante="rotulo">{tituloLinhas}</Texto>
        </View>
        <ScrollView ref={cab} horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", width: wTotal }}>
            {colunas.map((c) => (
              <View key={c.id} style={{ width: c.largura, height: cabAltura, justifyContent: "center", alignItems: "center", paddingHorizontal: 2 }}>
                {c.grupo ? <Texto variante="legenda" cor="textoSuave" centro numberOfLines={1}>{c.grupo}</Texto> : null}
                <Texto variante="rotulo" centro numberOfLines={2}>{c.titulo}</Texto>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView ref={corpo} style={{ flex: 1 }} keyboardShouldPersistTaps="handled" scrollEventThrottle={32}
        onLayout={(e) => setVista((v) => ({ ...v, h: e.nativeEvent.layout.height }))}
        onScroll={(e) => { const y = e.nativeEvent.contentOffset.y; setVista((v) => (Math.abs(v.y - y) < ALTURA ? v : { ...v, y })); }}>
        <View style={{ flexDirection: "row", height: linhas.length * ALTURA }}>
          <View style={{ width: wNome }}>
            <View style={{ height: de * ALTURA }} />
            <ColunaFixa linhas={fatia.map((l) => ({ id: l.id, rotulo: l.nome, motivo: l.motivo, alerta: l.alerta }))} largura={wNome} altura={ALTURA} />
          </View>
          <ScrollView horizontal style={{ flex: 1 }} scrollEventThrottle={16} keyboardShouldPersistTaps="handled"
            onScroll={(e) => cab.current?.scrollTo({ x: e.nativeEvent.contentOffset.x, animated: false })}>
            <View style={{ width: wTotal }}>
              <View style={{ height: de * ALTURA }} />
              {fatia.map((l, k) => {
                const r = de + k;
                return (
                  <View key={l.id} style={{ flexDirection: "row", height: ALTURA, borderBottomWidth: 1, borderColor: t.borda, backgroundColor: l.alerta ? t.superficieAlt : t.superficie }}>
                    {colunas.map((c, ci) => {
                      const cel = l.celulas[ci] ?? { texto: "" };
                      const rotulo = `${l.nome}, ${c.grupo ? `${c.grupo} ` : ""}${c.titulo}`;
                      const pend = pendentes.has(`${l.id}:${c.id}`);
                      if (!c.editavel || cel.bloqueio || pend) return <Leitura key={c.id} cel={pend ? { ...cel, sub: "salvando…" } : cel} largura={c.largura} rotulo={rotulo} onAviso={onAviso} />;
                      return (
                        <CelulaEditavel key={c.id} largura={c.largura} altura={ALTURA} valor={cel.texto} rotulo={`${rotulo}${cel.sub ? `, ${cel.sub}` : ""}`}
                          alerta={cel.alerta} vazio="·" editando={ativa?.r === r && ativa.c === ci}
                          onAbrir={() => setAtiva({ r, c: ci })} onConfirmar={(txt, av, bl) => confirmar(r, ci, txt, av, bl)} onNavegar={(dr, dc) => navegar(r, ci, dr, dc)} />
                      );
                    })}
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

/** Célula só de leitura. Se está travada, tocar explica o motivo (nada de célula muda sem dizer por quê). */
const Leitura = memo(function Leitura({ cel, largura, rotulo, onAviso }: { cel: Cel; largura: number; rotulo: string; onAviso: (m: string) => void }) {
  const t = useTema();
  const miolo = (
    <>
      <Texto cor={cel.alerta ? "erro" : "texto"} numberOfLines={1}>{cel.texto || "·"}</Texto>
      {cel.sub ? <Texto variante="legenda" cor={cel.alerta ? "erro" : "textoSuave"} numberOfLines={1}>{cel.sub}</Texto> : null}
    </>
  );
  const caixa = { width: largura, height: ALTURA, justifyContent: "center", alignItems: "center", borderRightWidth: 1, borderColor: t.borda } as const;
  const rot = `${rotulo}: ${cel.texto || "vazio"}${cel.sub ? `, ${cel.sub}` : ""}`;
  if (!cel.bloqueio) return <View accessible accessibilityLabel={rot} style={caixa}>{miolo}</View>;
  const motivo = cel.bloqueio;
  return (
    <Pressable onPress={() => onAviso(motivo)} accessibilityRole="button" accessibilityLabel={`${rot}. Travada. Toque para saber o motivo`}
      style={(s: EstadoPressable) => [caixa, { backgroundColor: t.desabilitado }, s.hovered && { backgroundColor: t.superficieAlt }, s.focused && anelFoco(t)]}>
      {miolo}
    </Pressable>
  );
});
