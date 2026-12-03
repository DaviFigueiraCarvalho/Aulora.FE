// Estado interativo compartilhado: hover/focus existem só na web (react-native-web) e vêm no callback do Pressable.
import { useEffect, useState } from "react";
import { AccessibilityInfo, type PressableStateCallbackType } from "react-native";
import { ALVO_MIN, ANEL_FOCO, type Tokens } from "@/theme/tokens";

export type EstadoPressable = PressableStateCallbackType & { hovered?: boolean; focused?: boolean };

/** Anel de foco único para todo o app (contorno, não sombra: não corta em `overflow: hidden`). */
export const anelFoco = (t: Tokens) =>
  ({ outlineStyle: "solid", outlineWidth: ANEL_FOCO, outlineColor: t.foco, outlineOffset: 2 }) as const;

export const alvoMinimo = { minHeight: ALVO_MIN, minWidth: ALVO_MIN } as const;

/** Respeita "reduzir movimento" do sistema; animações opcionais devem desligar quando `true`. */
export function useReduzirMovimento(): boolean {
  const [reduzir, setReduzir] = useState(false);
  useEffect(() => {
    let vivo = true;
    AccessibilityInfo.isReduceMotionEnabled().then((v) => vivo && setReduzir(v)).catch(() => {});
    const s = AccessibilityInfo.addEventListener("reduceMotionChanged", setReduzir);
    return () => { vivo = false; s.remove(); };
  }, []);
  return reduzir;
}
