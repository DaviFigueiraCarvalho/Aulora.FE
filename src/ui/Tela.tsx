import { Fragment, useRef, useState, type ReactNode } from "react";
import { type NativeScrollEvent, type NativeSyntheticEvent, Platform, type GestureResponderEvent, RefreshControl, ScrollView, type ScrollViewProps, View, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { breakpoints, espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "./Texto";

/** Largura máxima do conteúdo de leitura/formulário; telas de grade usam `larga`. */
const LARGURA_TEXTO = 720;
const WEB = Platform.OS === "web";
const PUXAR = 70;

/**
 * Tela rolável com "puxar para atualizar": recarrega os dados da tela (remonta o conteúdo, que busca de novo).
 * No app nativo usa o RefreshControl; no navegador do celular, que não tem isso dentro de uma área rolável, um gesto equivalente.
 */
export function Tela({
  children, rolavel = true, larga, semPadding,
}: { children: ReactNode; rolavel?: boolean; larga?: boolean; semPadding?: boolean }) {
  const t = useTema();
  const ins = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [rodada, setRodada] = useState(0);
  const [atualizando, setAtualizando] = useState(false);
  const [puxado, setPuxado] = useState(0);
  const topo = useRef(true);
  const inicio = useRef<number | null>(null);
  const pad = semPadding ? 0 : width >= breakpoints.medio ? espaco.xl : espaco.lg;
  const miolo = { width: "100%", maxWidth: larga ? undefined : LARGURA_TEXTO, alignSelf: larga ? "stretch" : "flex-start", padding: pad, gap: espaco.lg } as const;
  const base = { flex: 1, backgroundColor: t.fundo, paddingLeft: ins.left, paddingRight: ins.right, paddingBottom: ins.bottom } as const;
  const recarregar = () => { setAtualizando(true); setRodada((n) => n + 1); setTimeout(() => setAtualizando(false), 800); };
  const gesto: ScrollViewProps = WEB ? {
    onScroll: (e: NativeSyntheticEvent<NativeScrollEvent>) => { topo.current = e.nativeEvent.contentOffset.y <= 0; },
    scrollEventThrottle: 32,
    onTouchStart: (e: GestureResponderEvent) => { inicio.current = topo.current ? e.nativeEvent.touches[0]?.pageY ?? null : null; },
    onTouchMove: (e: GestureResponderEvent) => { if (inicio.current != null) setPuxado(Math.max(0, Math.min((e.nativeEvent.touches[0]?.pageY ?? inicio.current) - inicio.current, 110))); },
    onTouchEnd: () => { if (puxado >= PUXAR) recarregar(); inicio.current = null; setPuxado(0); },
  } : { refreshControl: <RefreshControl refreshing={atualizando} onRefresh={recarregar} /> };
  const altura = WEB ? (atualizando ? 40 : puxado * 0.5) : 0;
  return rolavel ? (
    <ScrollView style={base} contentContainerStyle={miolo} keyboardShouldPersistTaps="handled" {...gesto}>
      {altura > 0 ? <View style={{ height: altura, alignItems: "center", justifyContent: "center" }}><Texto variante="legenda" cor="textoSuave">{atualizando ? "Atualizando…" : puxado >= PUXAR ? "Solte para atualizar" : "Puxe para atualizar"}</Texto></View> : null}
      <Fragment key={rodada}>{children}</Fragment>
    </ScrollView>
  ) : (
    <View style={[base, miolo]}>{children}</View>
  );
}
