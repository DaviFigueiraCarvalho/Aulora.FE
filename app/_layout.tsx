import "../global.css";
import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { View } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { gestor, useSessao } from "@/auth/sessao";
import { EscolaProvider, useEscola } from "@/escola/EscolaProvider";
import { apagarSeVencido } from "@/seguranca/cofre";
import { Privacidade } from "@/seguranca/Privacidade";
import { recursoAtivo } from "@/seguranca/regras";
import { ThemeProvider, useTema } from "@/theme/ThemeProvider";
import { Carregando, EstadoErro, Texto, ToastProvider } from "@/ui";
import { espaco } from "@/theme/tokens";

function Navegacao() {
  const t = useTema();
  const sessao = useSessao();
  const escola = useEscola();

  useEffect(() => { void apagarSeVencido().finally(() => gestor.restaurar()); }, []);

  const pronto = escola.status !== "carregando" && sessao.tipo !== "restaurando";
  if (!pronto) {
    return <View style={{ flex: 1, backgroundColor: t.fundo, padding: espaco.xl, justifyContent: "center" }}><Carregando rotulo="Abrindo o Aulora" linhas={2} /></View>;
  }
  if (sessao.tipo === "indisponivel") {
    return (
      <View style={{ flex: 1, backgroundColor: t.fundo, padding: espaco.xl, justifyContent: "center", gap: espaco.lg }}>
        <Texto variante="titulo">Sem conexão com o servidor</Texto>
        <EstadoErro titulo="Não deu para abrir sua sessão" mensagem="Sua sessão continua salva. Confira a internet e tente de novo." onTentar={() => void gestor.restaurar()} />
      </View>
    );
  }
  const semEscola = escola.status !== "pronta";
  const anonima = sessao.tipo === "anonima";
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerStyle: { backgroundColor: t.principal }, headerTintColor: t.sobrePrincipal, contentStyle: { backgroundColor: t.fundo }, headerShown: false }}>
        <Stack.Protected guard={semEscola}>
          <Stack.Screen name="escola" />
        </Stack.Protected>
        <Stack.Protected guard={!semEscola && anonima}>
          <Stack.Screen name="login" />
        </Stack.Protected>
        <Stack.Protected guard={!semEscola && anonima && recursoAtivo(escola.features, "recuperacaoSenha")}>
          <Stack.Screen name="recuperar-senha" />
          <Stack.Screen name="redefinir-senha" />
        </Stack.Protected>
        <Stack.Protected guard={!semEscola && sessao.tipo === "autenticada"}>
          <Stack.Screen name="seguranca" options={{ headerShown: true, title: "Segurança da conta" }} />
          <Stack.Screen name="index" />
          <Stack.Screen name="professor" />
          <Stack.Screen name="secretaria" />
          <Stack.Screen name="coordenacao" />
          <Stack.Screen name="direcao" />
        </Stack.Protected>
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="prototipo" options={{ headerShown: true }} />
          <Stack.Screen name="prototipo-sqlite" options={{ headerShown: true }} />
          <Stack.Screen name="diario" options={{ headerShown: true }} />
          <Stack.Screen name="galeria" options={{ headerShown: true }} />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function Raiz() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <EscolaProvider>
            <Privacidade><Navegacao /></Privacidade>
          </EscolaProvider>
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
