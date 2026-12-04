// Telas com CPF, ficha médica ou segredos: impede captura/gravação onde a plataforma permite (Android FLAG_SECURE, iOS). Web: sem efeito.
import { useEffect } from "react";
import { preventScreenCaptureAsync, allowScreenCaptureAsync } from "expo-screen-capture";

export function useTelaSensivel(): void {
  useEffect(() => {
    void preventScreenCaptureAsync("sensivel").catch(() => {});
    return () => { void allowScreenCaptureAsync("sensivel").catch(() => {}); };
  }, []);
}
