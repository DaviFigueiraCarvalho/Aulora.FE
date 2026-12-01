import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { criarTokens, marcaDoAmbiente, type Marca, type Tokens } from "./tokens";

const Ctx = createContext<Tokens | null>(null);

/** `marca` opcional: plano Personalizado injeta o par vindo da API; senão vale o do ambiente. */
export function ThemeProvider({ children, marca }: { children: ReactNode; marca?: Marca }) {
  const esquema = useColorScheme() === "dark" ? "dark" : "light";
  const tokens = useMemo(
    () => criarTokens(marca ?? marcaDoAmbiente(), esquema, __DEV__ ? (m) => console.warn(m) : undefined),
    [marca, esquema],
  );
  return <Ctx.Provider value={tokens}>{children}</Ctx.Provider>;
}

export function useTema(): Tokens {
  const t = useContext(Ctx);
  if (!t) throw new Error("useTema fora do ThemeProvider");
  return t;
}
