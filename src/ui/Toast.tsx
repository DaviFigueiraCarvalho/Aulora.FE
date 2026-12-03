import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ALVO_MIN, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "./Texto";

import { coresDoToast, type TipoToast } from "./cores";

export type { TipoToast };
export { coresDoToast };
interface Item { id: number; texto: string; tipo: TipoToast }
const Ctx = createContext<((texto: string, tipo?: TipoToast) => void) | null>(null);
const DURACAO_MS = 4000;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<Item[]>([]);
  const seq = useRef(0);
  const mostrar = useCallback((texto: string, tipo: TipoToast = "info") => {
    const id = ++seq.current;
    setItens((l) => [...l.slice(-2), { id, texto, tipo }]);
  }, []);
  const fechar = useCallback((id: number) => setItens((l) => l.filter((i) => i.id !== id)), []);
  const valor = useMemo(() => mostrar, [mostrar]);
  return (
    <Ctx.Provider value={valor}>
      {children}
      <Pilha itens={itens} onFechar={fechar} />
    </Ctx.Provider>
  );
}

export function useToast() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useToast fora do ToastProvider");
  return c;
}

function Pilha({ itens, onFechar }: { itens: Item[]; onFechar: (id: number) => void }) {
  const ins = useSafeAreaInsets();
  return (
    <View pointerEvents="box-none" style={{ position: "absolute", left: espaco.lg, right: espaco.lg, bottom: ins.bottom + espaco.lg, alignItems: "center", gap: espaco.sm }}>
      {itens.map((i) => <Balao key={i.id} item={i} onFechar={onFechar} />)}
    </View>
  );
}

function Balao({ item, onFechar }: { item: Item; onFechar: (id: number) => void }) {
  const t = useTema();
  const c = coresDoToast(t, item.tipo);
  useEffect(() => {
    const h = setTimeout(() => onFechar(item.id), item.tipo === "erro" ? DURACAO_MS * 2 : DURACAO_MS);
    return () => clearTimeout(h);
  }, [item, onFechar]);
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion={item.tipo === "erro" ? "assertive" : "polite"}
      style={{ maxWidth: 480, minHeight: ALVO_MIN, justifyContent: "center", paddingHorizontal: espaco.lg, paddingVertical: espaco.sm, borderRadius: raio.md,
        backgroundColor: c.fundo, borderWidth: 1, borderColor: c.borda, boxShadow: t.elevacao.flutuante }}
    >
      <Texto variante="corpo">{item.texto}</Texto>
    </View>
  );
}
