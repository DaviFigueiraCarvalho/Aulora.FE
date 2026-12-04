import { useEffect, useState } from "react";
import { Animated, View } from "react-native";
import { espaco, movimento, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao } from "./Botao";
import { Texto } from "./Texto";
import { useReduzirMovimento } from "./estado";

/** Vazio: diz o que falta e o que fazer. Sem ilustração decorativa. */
export function EstadoVazio({ titulo, descricao, acao }: { titulo: string; descricao?: string; acao?: { rotulo: string; onPress: () => void } }) {
  return (
    <View style={{ gap: espaco.sm, paddingVertical: espaco.xl, alignItems: "flex-start" }} accessibilityRole="summary">
      <Texto variante="subtitulo">{titulo}</Texto>
      {descricao ? <Texto cor="textoSuave">{descricao}</Texto> : null}
      {acao ? <Botao rotulo={acao.rotulo} onPress={acao.onPress} variante="secundario" /> : null}
    </View>
  );
}

/** Erro com saída: nomeia o problema e oferece nova tentativa. A mensagem é anunciada ao aparecer. */
export function EstadoErro({ titulo = "Não deu certo", mensagem, onTentar }: { titulo?: string; mensagem: string; onTentar?: () => void }) {
  const t = useTema();
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{ gap: espaco.sm, padding: espaco.lg, borderRadius: raio.md, backgroundColor: t.erroSuave, borderWidth: 1, borderColor: t.erro, alignItems: "flex-start" }}
    >
      <Texto variante="corpoForte" cor="erro">{titulo}</Texto>
      <Texto>{mensagem}</Texto>
      {onTentar ? <Botao rotulo="Tentar de novo" onPress={onTentar} variante="secundario" /> : null}
    </View>
  );
}

/** Esqueleto de carregamento. Pulsa devagar; com "reduzir movimento" fica parado. */
export function Carregando({ linhas = 3, rotulo = "Carregando" }: { linhas?: number; rotulo?: string }) {
  const t = useTema();
  const reduzir = useReduzirMovimento();
  const [v] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduzir) { v.setValue(1); return; }
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 0.5, duration: movimento.lento * 3, useNativeDriver: false }),
        Animated.timing(v, { toValue: 1, duration: movimento.lento * 3, useNativeDriver: false }),
      ]),
    );
    a.start();
    return () => a.stop();
  }, [reduzir, v]);
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={rotulo} accessibilityState={{ busy: true }} style={{ gap: espaco.md }}>
      {Array.from({ length: linhas }, (_, i) => (
        <Animated.View key={i} style={{ height: 16, width: i === linhas - 1 ? "60%" : "100%", borderRadius: raio.sm, backgroundColor: t.borda, opacity: v }} />
      ))}
    </View>
  );
}

/** Faixa de sem conexão. Só apresenta: quem detecta a rede (Fase 7) decide `offline` e `pendentes`. */
export function BannerOffline({ offline, pendentes = 0, guardaNoAparelho = false }: { offline: boolean; pendentes?: number; guardaNoAparelho?: boolean }) {
  const t = useTema();
  if (!offline) return null;
  const txt = pendentes > 0
    ? `Sem conexão. ${pendentes} ${pendentes === 1 ? "lançamento aguarda" : "lançamentos aguardam"} envio e seguem salvos neste aparelho.`
    : guardaNoAparelho ? "Sem conexão. Chamada e notas ficam salvas neste aparelho e seguem quando a internet voltar."
    : "Sem conexão. Para lançar chamada e notas é preciso internet.";
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: t.avisoSuave, borderBottomWidth: 1, borderColor: t.aviso, paddingHorizontal: espaco.lg, paddingVertical: espaco.sm }}>
      <Texto variante="rotulo" cor="texto">{txt}</Texto>
    </View>
  );
}
