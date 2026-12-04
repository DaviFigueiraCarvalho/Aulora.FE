import { Tabs } from "expo-router";
import { AreaAutenticada } from "@/shell/AreaAutenticada";
import { espaco, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

/** Celular é o canal principal: três abas, sem ícone decorativo. */
export default function Layout() {
  const t = useTema();
  // Telas de trabalho ficam fora da barra. NÃO usar `href: null`: no web ele impede a navegação por router.push (verificado no e2e).
  const oculta = { tabBarButton: () => null, tabBarItemStyle: { display: "none" as const } };
  const aba = { tabBarIcon: () => null, tabBarIconStyle: { display: "none" as const } };
  return (
    <AreaAutenticada perfil="professor">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: t.principalTexto,
          tabBarInactiveTintColor: t.textoSuave,
          tabBarStyle: { backgroundColor: t.superficie, borderTopColor: t.borda, minHeight: 56 },
          tabBarLabelStyle: { ...tipografia.corpoForte, paddingVertical: espaco.sm },
          sceneStyle: { backgroundColor: t.fundo },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Hoje", ...aba }} />
        <Tabs.Screen name="turmas" options={{ title: "Turmas", ...aba }} />
        <Tabs.Screen name="pendentes" options={{ title: "Pendentes", ...aba }} />
        {/* Telas de trabalho: fora da barra, mas com o voltar do sistema (Android) funcionando. */}
        <Tabs.Screen name="aula/[id]" options={{ ...oculta, title: "Chamada" }} />
        <Tabs.Screen name="turma/[id]" options={{ ...oculta, title: "Turma" }} />
        <Tabs.Screen name="mapao" options={{ ...oculta, title: "Mapão" }} />
        <Tabs.Screen name="notas/[id]" options={{ ...oculta, title: "Notas" }} />
      </Tabs>
    </AreaAutenticada>
  );
}
