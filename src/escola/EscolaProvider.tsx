import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { features as buscarFeatures, temaPublico, type Features, type TemaPublico } from "@/api/publico";
import { escolaDoHost, gravarEscolaSalva, lerEscolaSalva } from "@/auth/plataforma";
import { useControleTema } from "@/theme/ThemeProvider";
import { temaDaEscola } from "./tema";

export type StatusEscola = "carregando" | "precisaCodigo" | "pronta" | "erro";
interface Ctx {
  status: StatusEscola;
  /** Código explícito (app/dev). `null` no web por subdomínio: o servidor deduz do Origin. */
  codigo: string | null;
  tema: TemaPublico | null;
  features: Features | null;
  erro: string | null;
  definirCodigo: (c: string) => Promise<void>;
  esquecer: () => Promise<void>;
  tentarDeNovo: () => void;
}
const C = createContext<Ctx | null>(null);

/** Identifica a escola e aplica o tema ANTES do login (RNF-20). */
export function EscolaProvider({ children }: { children: ReactNode }) {
  const { definirEscola } = useControleTema();
  const [status, setStatus] = useState<StatusEscola>("carregando");
  const [codigo, setCodigo] = useState<string | null>(null);
  const [tema, setTema] = useState<TemaPublico | null>(null);
  const [features, setFeatures] = useState<Features | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [tentativa, setTentativa] = useState(0);

  const carregar = useCallback(async (cod: string | null, sinal?: AbortSignal): Promise<boolean> => {
    setStatus("carregando"); setErro(null);
    try {
      const [t, f] = await Promise.all([temaPublico(cod, sinal), buscarFeatures(cod, sinal)]);
      if (!t.nome) throw new ErroApi(404, "Não encontramos essa escola. Confira o código.");
      setCodigo(cod); setTema(t); setFeatures(f);
      definirEscola(temaDaEscola(t));
      setStatus("pronta");
      return true;
    } catch (e) {
      if (sinal?.aborted) return false;
      setErro(e instanceof ErroApi && e.status === 404 ? e.titulo : mensagemDeErro(e));
      setStatus("erro");
      return false;
    }
  }, [definirEscola]);

  useEffect(() => {
    const ac = new AbortController();
    void (async () => {
      const host = escolaDoHost();
      if (host) { await carregar(null, ac.signal); return; }
      const salvo = await lerEscolaSalva();
      if (!salvo) { setStatus("precisaCodigo"); return; }
      await carregar(salvo, ac.signal);
    })();
    return () => ac.abort();
  }, [carregar, tentativa]);

  const definirCodigo = useCallback(async (c: string) => {
    const limpo = c.trim().toLowerCase();
    // Só lembra o código se a escola existe.
    if (await carregar(limpo)) await gravarEscolaSalva(limpo);
  }, [carregar]);
  const esquecer = useCallback(async () => {
    await gravarEscolaSalva(null); definirEscola(null); setTema(null); setFeatures(null); setCodigo(null); setStatus("precisaCodigo");
  }, [definirEscola]);
  const valor = useMemo<Ctx>(() => ({ status, codigo, tema, features, erro, definirCodigo, esquecer, tentarDeNovo: () => setTentativa((n) => n + 1) }),
    [status, codigo, tema, features, erro, definirCodigo, esquecer]);
  return <C.Provider value={valor}>{children}</C.Provider>;
}

export function useEscola(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error("useEscola fora do EscolaProvider");
  return c;
}
