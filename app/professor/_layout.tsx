import { MaterialIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { AreaAutenticada } from "@/shell/AreaAutenticada";
import { espaco, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

/** Celular é o canal principal: quatro abas com ícone Material e rótulo. */
export default function Layout() {
  const t = useTema();
  // Telas de trabalho ficam fora da barra. NÃO usar `href: null`: no web ele impede a navegação por router.push (verificado no e2e).
  const oculta = { tabBarButton: () => null, tabBarItemStyle: { display: "none" as const } };
  const aba = (nome: React.ComponentProps<typeof MaterialIcons>["name"]) => ({ tabBarIcon: ({ color }: { color: unknown }) => <MaterialIcons name={nome} size={24} color={color as string} /> });
  return (
    <AreaAutenticada perfil="professor">
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: t.principalTexto,
          tabBarInactiveTintColor: t.textoSuave,
          tabBarStyle: { backgroundColor: t.superficie, borderTopColor: t.borda, minHeight: 68, paddingTop: espaco.xs },
          tabBarLabelStyle: { ...tipografia.rotulo, paddingBottom: espaco.xs },
          sceneStyle: { backgroundColor: t.fundo },
        }}
      >
        <Tabs.Screen name="index" options={{ title: "Hoje", ...aba("today") }} />
        <Tabs.Screen name="turmas" options={{ title: "Turmas", ...aba("groups") }} />
        <Tabs.Screen name="mapao" options={{ title: "Notas", ...aba("grid-on") }} />
        <Tabs.Screen name="pendentes" options={{ title: "Pendentes", ...aba("sync") }} />
        {/* Telas de trabalho: fora da barra, mas com o voltar do sistema (Android) funcionando. */}
        <Tabs.Screen name="aula/[id]" options={{ ...oculta, title: "Chamada" }} />
        <Tabs.Screen name="turma/[id]" options={{ ...oculta, title: "Turma" }} />
                <Tabs.Screen name="notas/[id]" options={{ ...oculta, title: "Notas" }} />
      </Tabs>
    </AreaAutenticada>
  );
}
