import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { aplicarIdentidade } from "./aplicarIdentidade";
import { resolverEsquema, resolverMarca, type Preferencia, type TemaEscola } from "./escola";
import { criarTokens, marcaDoAmbiente, type Marca, type Tokens } from "./tokens";

interface Controle {
  preferencia: Preferencia;
  definirPreferencia: (p: Preferencia) => void;
  escola: TemaEscola | null;
  /** Aplica (ou remove, com `null`) o tema da escola vindo da API, sem recarregar. */
  definirEscola: (e: TemaEscola | null) => void;
}

const Ctx = createContext<{ tokens: Tokens; controle: Controle } | null>(null);
// eslint-disable-next-line no-console -- só em desenvolvimento, mensagem de contraste (sem dado pessoal)
const avisar = __DEV__ ? (m: string) => console.warn(m) : undefined;

/** `marcaInicial`/`escolaInicial`: só para galeria e testes. Normal: ambiente, trocado por `definirEscola` no login. */
export function ThemeProvider({
  children, marcaInicial, escolaInicial = null, preferenciaInicial = "sistema",
}: { children: ReactNode; marcaInicial?: Marca; escolaInicial?: TemaEscola | null; preferenciaInicial?: Preferencia }) {
  const sistema = useColorScheme();
  const [preferencia, definirPreferencia] = useState<Preferencia>(preferenciaInicial);
  const [escola, definirEscolaEstado] = useState<TemaEscola | null>(escolaInicial);
  const esquema = resolverEsquema(preferencia, sistema);
  const ambiente = useMemo(() => marcaInicial ?? marcaDoAmbiente(), [marcaInicial]);
  const marca = useMemo(() => resolverMarca(escola, ambiente, avisar), [escola, ambiente]);
  const tokens = useMemo(() => criarTokens(marca, esquema, avisar), [marca, esquema]);
  const definirEscola = useCallback((e: TemaEscola | null) => definirEscolaEstado(e), []);
  useEffect(() => aplicarIdentidade(escola), [escola]);
  const valor = useMemo(
    () => ({ tokens, controle: { preferencia, definirPreferencia, escola, definirEscola } }),
    [tokens, preferencia, escola, definirEscola],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useTema(): Tokens {
  const c = useContext(Ctx);
  if (!c) throw new Error("useTema fora do ThemeProvider");
  return c.tokens;
}

export function useControleTema(): Controle {
  const c = useContext(Ctx);
  if (!c) throw new Error("useControleTema fora do ThemeProvider");
  return c.controle;
}
