import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { configuracoes, type Configuracao } from "@/api/configuracoes";
import { features, type Features } from "@/api/publico";
import { podeFazer } from "@/auth/permissoes";
import { useUsuario } from "@/auth/sessao";
import { useEscola } from "@/escola/EscolaProvider";
import { mensagemDeErro } from "@/api/client";
import { Carregando, EstadoErro, Tela, Texto } from "@/ui";

interface Ctx { modulos: Readonly<Record<string, boolean>>; config: Readonly<Record<string, unknown>> }
const C = createContext<Ctx | null>(null);

/**
 * Início da sessão: módulos ligados (`/features`) e configurações efetivas.
 * O registro de configurações só é legível pela Direção (contrato pendente para os demais perfis).
 */
export function ConfigProvider({ children }: { children: ReactNode }) {
  const u = useUsuario();
  const { codigo } = useEscola();
  const [dados, setDados] = useState<Ctx | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [n, setN] = useState(0);
  const diretor = podeFazer(u.funcoes, "Diretor");

  useEffect(() => {
    const ac = new AbortController();
    void (async () => {
      try {
        const [f, cfg]: [Features, Configuracao[]] = await Promise.all([
          features(codigo, ac.signal),
          diretor ? configuracoes(ac.signal) : Promise.resolve([]),
        ]);
        setDados({ modulos: f.modulos ?? {}, config: Object.fromEntries(cfg.filter((c) => c.chave).map((c) => [c.chave as string, c.valor])) });
      } catch (e) {
        if (!ac.signal.aborted) setErro(mensagemDeErro(e));
      }
    })();
    return () => ac.abort();
  }, [codigo, diretor, n]);

  const valor = useMemo(() => dados, [dados]);
  if (erro) return <Tela><Texto variante="titulo">Não foi possível abrir a escola</Texto><EstadoErro mensagem={erro} onTentar={() => { setErro(null); setN((x) => x + 1); }} /></Tela>;
  if (!valor) return <Tela><Carregando rotulo="Carregando a escola" /></Tela>;
  return <C.Provider value={valor}>{children}</C.Provider>;
}

function useCtx(): Ctx {
  const c = useContext(C);
  if (!c) throw new Error("fora do ConfigProvider");
  return c;
}
/** Módulo opcional ligado? Módulo que o backend não controla por plano (núcleo) conta como ligado. */
export function useCapacidade(modulo?: string): boolean {
  const { modulos } = useCtx();
  return !modulo || !(modulo in modulos) || modulos[modulo] === true;
}
/** Configuração efetiva (`undefined` se o perfil não a lê ou a chave não existe). */
export function useConfig<T = unknown>(chave: string): T | undefined {
  return useCtx().config[chave] as T | undefined;
}
