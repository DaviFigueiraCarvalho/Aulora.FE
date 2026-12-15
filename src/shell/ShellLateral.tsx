import { useState } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { Slot, useRouter, usePathname } from "expo-router";
import type { Perfil } from "@/auth/permissoes";
import { useCapacidade } from "@/config/ConfigProvider";
import { breakpoints, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Dialogo, Icone, Texto } from "@/ui";
import { alvoMinimo, anelFoco, type EstadoPressable } from "@/ui/estado";
import { AreaAutenticada } from "./AreaAutenticada";
import { caminho, ICONE_INICIO, INICIO, NAV, type ItemNav } from "./navegacao";

type PerfilLateral = Exclude<Perfil, "professor">;

/** Secretaria, coordenação e direção: navegação lateral no web largo, menu compacto no celular. */
export function ShellLateral({ perfil }: { perfil: PerfilLateral }) {
  const [menu, setMenu] = useState(false);
  const { width } = useWindowDimensions();
  const largo = width >= breakpoints.largo;
  return (
    <AreaAutenticada perfil={perfil} aoMenu={largo ? undefined : () => setMenu(true)}>
      <View style={{ flex: 1, flexDirection: "row" }}>
        {largo ? <ScrollView style={{ flexGrow: 0, width: 240 }}><Itens perfil={perfil} /></ScrollView> : null}
        <View style={{ flex: 1 }}><Slot /></View>
      </View>
      <Dialogo aberto={menu && !largo} titulo="Menu" onFechar={() => setMenu(false)} acoes={<Botao rotulo="Fechar" variante="fantasma" onPress={() => setMenu(false)} />}>
        <Itens perfil={perfil} aoEscolher={() => setMenu(false)} />
      </Dialogo>
    </AreaAutenticada>
  );
}

function Itens({ perfil, aoEscolher }: { perfil: PerfilLateral; aoEscolher?: () => void }) {
  const t = useTema();
  const inicio: ItemNav = { secao: "", rotulo: INICIO[perfil], icone: ICONE_INICIO[perfil] };
  return (
    <View accessibilityRole="menu" style={{ padding: espaco.md, gap: espaco.xs, borderRightWidth: aoEscolher ? 0 : 1, borderColor: t.borda, flex: 1 }}>
      {[inicio, ...NAV[perfil]].map((i) => <Item key={i.secao} perfil={perfil} item={i} aoEscolher={aoEscolher} />)}
    </View>
  );
}

function Item({ perfil, item, aoEscolher }: { perfil: PerfilLateral; item: ItemNav; aoEscolher?: () => void }) {
  const t = useTema();
  const r = useRouter();
  const pathname = usePathname();
  const ligado = useCapacidade(item.modulo);
  if (!ligado) return null; // módulo desligado não aparece
  const href = caminho(perfil, item.secao);
  const ativo = item.secao ? pathname === href || pathname.startsWith(href + "/") : pathname === href;
  return (
    <Pressable
      accessibilityRole="menuitem"
      accessibilityState={{ selected: ativo }}
      onPress={() => { aoEscolher?.(); r.push(href as never); }}
      style={(s: EstadoPressable) => [alvoMinimo, { flexDirection: "row", alignItems: "center", gap: espaco.md, paddingHorizontal: espaco.md, borderRadius: raio.md,
        backgroundColor: ativo ? t.principal : s.hovered || s.pressed ? t.principalSuave : "transparent" }, s.focused && anelFoco(t)]}
    >
      <Icone name={item.icone} size={22} color={ativo ? t.sobrePrincipal : t.principalTexto} />
      <Texto variante="corpoForte" cor={ativo ? "sobrePrincipal" : "texto"}>{item.rotulo}</Texto>
    </Pressable>
  );
}
