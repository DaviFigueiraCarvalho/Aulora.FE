import { useState } from "react";
import { Image, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useUsuario } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { banco } from "@/offline/banco";
import { useOnline } from "@/offline/useOnline";
import { useSync } from "@/offline/useSync";
import { logoDaEscola } from "@/theme/escola";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { BannerOffline, Icone, Texto, type NomeIcone } from "@/ui";
import { alvoMinimo, anelFoco, type EstadoPressable } from "@/ui/estado";
import { IndicadorSync } from "./IndicadorSync";
import { MenuConta } from "./MenuConta";

/** Faixa de topo: escola à esquerda, conta à direita, aviso de sem conexão logo abaixo. `aoMenu` só no layout compacto. */
export function Cabecalho({ aoMenu }: { aoMenu?: () => void }) {
  const t = useTema();
  const u = useUsuario();
  const { tema } = useEscola();
  const online = useOnline();
  const sync = useSync();
  const ins = useSafeAreaInsets();
  const [conta, setConta] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const logo = logoDaEscola(tema);
  return (
    <View>
      <View style={{ backgroundColor: t.principal, paddingTop: ins.top, paddingLeft: ins.left + espaco.md, paddingRight: ins.right + espaco.md, flexDirection: "row", alignItems: "center", gap: espaco.sm, minHeight: 56 + ins.top }}>
        {aoMenu ? <Botaozinho rotulo="Menu" icone="menu" onPress={aoMenu} /> : null}
        {logo ? <Image source={{ uri: logo }} accessibilityIgnoresInvertColors accessibilityLabel={`Logo de ${tema?.nome ?? "escola"}`} style={{ width: 28, height: 28 }} resizeMode="contain" /> : null}
        <Texto variante="corpoForte" cor="sobrePrincipal" numberOfLines={1}>{u.escolaNome ?? tema?.nome ?? "Aulora"}</Texto>
        <View style={{ flex: 1 }} />
        <IndicadorSync />
        <Botaozinho rotulo={u.nome ?? u.username ?? "Conta"} onPress={() => setConta(true)} descricao="Abrir menu da conta" />
        <Botaozinho rotulo="Sair" icone="logout" onPress={() => setSaindo(true)} descricao="Sair da conta" />
      </View>
      <BannerOffline offline={!online} pendentes={sync.resumo.total} guardaNoAparelho={sync.ativo && banco.persistente} />
      <MenuConta aberto={conta} onFechar={() => setConta(false)} />
      <MenuConta aberto={saindo} sairDireto onFechar={() => setSaindo(false)} />
    </View>
  );
}

function Botaozinho({ rotulo, onPress, descricao, icone }: { rotulo: string; onPress: () => void; descricao?: string; icone?: NomeIcone }) {
  const t = useTema();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={descricao ?? rotulo}
      style={(s: EstadoPressable) => [alvoMinimo, { justifyContent: "center", paddingHorizontal: espaco.sm, maxWidth: 220, opacity: s.pressed ? 0.7 : 1 }, s.focused && { ...anelFoco(t), outlineColor: t.sobrePrincipal }]}
    >
      {icone ? <Icone name={icone} size={26} color={t.sobrePrincipal} /> : <Texto variante="rotulo" cor="sobrePrincipal" numberOfLines={1}>{rotulo}</Texto>}
    </Pressable>
  );
}
