import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTema } from "@/theme/ThemeProvider";
import { ToastProvider } from "@/ui/Toast";

function Navegacao() {
  const t = useTema();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: t.principal },
          headerTintColor: t.sobrePrincipal,
          contentStyle: { backgroundColor: t.fundo },
        }}
      />
    </>
  );
}

export default function Raiz() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <ToastProvider>
          <Navegacao />
        </ToastProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
