import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AppState, View } from "react-native";
import { bloqueioAtivo, desbloquear } from "@/auth/biometria";
import { gestor } from "@/auth/sessao";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Texto } from "@/ui";

const SEGUNDOS_EM_SEGUNDO_PLANO = 30;

/** Camada opcional por biometria: cobre o app aberto ao abrir e ao voltar do segundo plano. Cai fora no web. */
export function Bloqueio({ children }: { children: ReactNode }) {
  const t = useTema();
  const [travado, setTravado] = useState<boolean | null>(null);
  const saiuEm = useRef<number | null>(null);
  const tentar = useCallback(async () => { if (await desbloquear()) setTravado(false); }, []);

  useEffect(() => { void bloqueioAtivo().then((a) => { setTravado(a); if (a) void tentar(); }); }, [tentar]);
  useEffect(() => {
    const s = AppState.addEventListener("change", (e) => {
      if (e !== "active") { saiuEm.current ??= Date.now(); return; }
      const fora = saiuEm.current ? (Date.now() - saiuEm.current) / 1000 : 0;
      saiuEm.current = null;
      if (fora >= SEGUNDOS_EM_SEGUNDO_PLANO) void bloqueioAtivo().then((a) => { if (a) { setTravado(true); void tentar(); } });
    });
    return () => s.remove();
  }, [tentar]);

  if (travado === null) return null;
  if (!travado) return <>{children}</>;
  return (
    <View style={{ flex: 1, backgroundColor: t.fundo, padding: espaco.xl, justifyContent: "center", gap: espaco.lg }}>
      <Texto variante="titulo">Aulora bloqueado</Texto>
      <Texto cor="textoSuave">Confirme com a biometria do aparelho para continuar.</Texto>
      <View style={{ gap: espaco.sm }}>
        <Botao rotulo="Desbloquear" onPress={() => void tentar()} />
        <Botao rotulo="Sair da conta" variante="fantasma" onPress={() => void gestor.sair()} />
      </View>
    </View>
  );
}
