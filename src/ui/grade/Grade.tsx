import { useCallback, useRef, useState } from "react";
import { ScrollView, View, useWindowDimensions, type ScrollViewInstance } from "react-native";
import { breakpoints } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "../Texto";
import { CelulaEditavel } from "./CelulaEditavel";
import { ColunaFixa, type RotuloLinha } from "./ColunaFixa";

export interface ColunaGrade { id: string; titulo: string; editavel?: boolean; largura?: number; teclado?: "decimal-pad" | "number-pad" }
export interface LinhaGrade extends RotuloLinha { celulas: readonly string[]; /** Por coluna: célula em alerta (texto em vermelho). */ alertas?: readonly boolean[] }

export interface GradeProps {
  tituloLinhas: string;
  colunas: readonly ColunaGrade[];
  linhas: readonly LinhaGrade[];
  /** Valida e grava. Devolve `null` se aceitou, ou a mensagem de erro (a célula fica aberta). */
  onEditar: (linha: number, coluna: number, texto: string) => string | null;
  altura?: number;
}

const L_MIN = 72;
const ALTURA = 52;

/** Grade editável genérica (aluno × colunas). Sem dado de negócio: o mapão real (Fase 6) a alimenta. */
export function Grade({ tituloLinhas, colunas, linhas, onEditar, altura = ALTURA }: GradeProps) {
  const t = useTema();
  const janela = useWindowDimensions().width;
  // A grade se mede pelo próprio contêiner (painel, coluna, janela), não pela janela.
  const [medida, setMedida] = useState(0);
  const width = medida || janela;
  const wNome = width >= breakpoints.medio ? 210 : 136;
  const fixas = colunas.reduce((s, c) => s + (c.largura ?? 0), 0);
  const livres = colunas.filter((c) => !c.largura).length;
  const wLivre = Math.max(L_MIN, Math.floor((width - wNome - fixas) / Math.max(1, livres)));
  const larg = (c: ColunaGrade) => c.largura ?? wLivre;
  const wTotal = colunas.reduce((s, c) => s + larg(c), 0);

  const [ativa, setAtiva] = useState<{ r: number; c: number } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const cab = useRef<ScrollViewInstance>(null);

  const confirmar = useCallback((r: number, c: number, texto: string, avancar: boolean, porBlur: boolean) => {
    const erro = onEditar(r, c, texto);
    if (erro) { setAviso(erro); if (porBlur) setAtiva(null); return false; }
    setAviso(null);
    setAtiva(avancar && r + 1 < linhas.length ? { r: r + 1, c } : null);
    return true;
  }, [onEditar, linhas.length]);

  return (
    <View onLayout={(e) => setMedida(Math.floor(e.nativeEvent.layout.width))} style={{ flex: 1, backgroundColor: t.superficie, borderTopWidth: 1, borderColor: t.borda }}>
      {aviso ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ padding: 8 }}><Texto variante="rotulo" cor="erro">{aviso}</Texto></View> : null}
      <View style={{ flexDirection: "row", height: altura, backgroundColor: t.superficieAlt, borderBottomWidth: 1, borderColor: t.borda }}>
        <View style={{ width: wNome, justifyContent: "center", paddingHorizontal: 12, borderRightWidth: 1, borderColor: t.borda }}>
          <Texto variante="rotulo">{tituloLinhas}</Texto>
        </View>
        <ScrollView ref={cab} horizontal scrollEnabled={false} showsHorizontalScrollIndicator={false} style={{ flex: 1 }}>
          <View style={{ flexDirection: "row", width: wTotal }}>
            {colunas.map((c) => (
              <View key={c.id} style={{ width: larg(c), height: altura, justifyContent: "center", alignItems: "center", paddingHorizontal: 2 }}>
                <Texto variante="rotulo" centro numberOfLines={2}>{c.titulo}</Texto>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
        <View style={{ flexDirection: "row" }}>
          <ColunaFixa linhas={linhas} largura={wNome} altura={altura} />
          <ScrollView
            horizontal
            style={{ flex: 1 }}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            onScroll={(e) => cab.current?.scrollTo({ x: e.nativeEvent.contentOffset.x, animated: false })}
          >
            <View style={{ width: wTotal }}>
              {linhas.map((l, r) => (
                <View key={l.id} style={{ flexDirection: "row", height: altura, borderBottomWidth: 1, borderColor: t.borda, backgroundColor: l.alerta ? t.superficieAlt : t.superficie }}>
                  {colunas.map((c, ci) => (
                    <CelulaEditavel
                      key={c.id}
                      largura={larg(c)}
                      altura={altura}
                      valor={l.celulas[ci] ?? ""}
                      rotulo={`${l.rotulo}, ${c.titulo}`}
                      teclado={c.teclado}
                      alerta={l.alertas?.[ci]}
                      somenteLeitura={!c.editavel}
                      editando={ativa?.r === r && ativa.c === ci}
                      onAbrir={() => setAtiva({ r, c: ci })}
                      onConfirmar={(txt, av, bl) => confirmar(r, ci, txt, av, bl)}
                    />
                  ))}
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </ScrollView>
    </View>
  );
}

