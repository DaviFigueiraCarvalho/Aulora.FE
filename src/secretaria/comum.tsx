// Peças compartilhadas das telas da secretaria: carga com retry, tabela (web) / cartões (celular), paginação, seletores.
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Pressable, View, useWindowDimensions, type ViewStyle } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { listarAlunos, listarAnos, listarSeries, listarTurmas, type AnoLetivo } from "@/api/secretaria";
import { breakpoints, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Carregando, EstadoErro, Select, Superficie, Texto, useToast, type SmartSelectOption } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { salvarArquivo } from "./salvarArquivo";

/** Carrega com cancelamento; `recarregar` é o "tentar de novo". `null` = carregando (também ao mudar os filtros). */
export function useCarga<T>(buscar: (sinal: AbortSignal) => Promise<T>, deps: readonly unknown[]) {
  const [n, setN] = useState(0);
  const chave = JSON.stringify([...deps, n]);
  const [r, setR] = useState<{ chave: string; dados?: T; erro?: string }>({ chave: "" });
  useEffect(() => {
    const ac = new AbortController();
    buscar(ac.signal).then((dados) => setR({ chave, dados })).catch((e) => { if (!ac.signal.aborted) setR({ chave, erro: mensagemDeErro(e) }); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);
  const atual = r.chave === chave;
  const recarregar = useCallback(() => setN((x) => x + 1), []);
  return { dados: atual && r.erro === undefined ? (r.dados ?? null) : null, erro: atual ? (r.erro ?? null) : null, recarregar };
}

/** Texto digitado com espera de 300 ms antes de virar consulta. */
export function useDebounce<T>(valor: T, ms = 300): T {
  const [v, setV] = useState(valor);
  useEffect(() => { const t = setTimeout(() => setV(valor), ms); return () => clearTimeout(t); }, [valor, ms]);
  return v;
}

export const useLargo = () => useWindowDimensions().width >= breakpoints.medio;

export function Estado({ erro, carregando, onTentar, rotulo }: { erro: string | null; carregando: boolean; onTentar: () => void; rotulo: string }) {
  return erro ? <EstadoErro mensagem={erro} onTentar={onTentar} /> : carregando ? <Carregando rotulo={rotulo} /> : null;
}

// ---- tabela densa (largo) e cartão (estreito) ----
export interface Coluna<T> { titulo: string; flex?: number; celula: (l: T) => ReactNode; alinharDireita?: boolean }

export function Lista<T>({ linhas, colunas, chave, cartao, abrir, rotuloLinha }: {
  linhas: readonly T[]; colunas: readonly Coluna<T>[]; chave: (l: T) => string | number; cartao: (l: T) => ReactNode; abrir?: (l: T) => void; rotuloLinha: (l: T) => string;
}) {
  const t = useTema();
  const largo = useLargo();
  const linha = (l: T, filhos: ReactNode, borda: boolean) => {
    const base: ViewStyle = largo
      ? { flexDirection: "row", alignItems: "center", minHeight: 48, paddingHorizontal: espaco.md, paddingVertical: espaco.sm, gap: espaco.md, borderTopWidth: borda ? 1 : 0, borderColor: t.borda }
      : { padding: espaco.lg, gap: espaco.xs };
    const estilo = (s: Partial<EstadoPressable>) => [base, (s.hovered || s.pressed) && abrir ? { backgroundColor: t.superficieAlt } : null, s.focused ? anelFoco(t) : null];
    return abrir ? (
      <Pressable key={chave(l)} onPress={() => abrir(l)} accessibilityRole="button" accessibilityLabel={rotuloLinha(l)} style={estilo}>{filhos}</Pressable>
    ) : <View key={chave(l)} style={estilo({})}>{filhos}</View>;
  };
  if (!largo) {
    return (
      <View style={{ gap: espaco.sm }}>
        {linhas.map((l) => <Superficie key={chave(l)} semPadding>{linha(l, cartao(l), false)}</Superficie>)}
      </View>
    );
  }
  return (
    <Superficie semPadding>
      <View style={{ flexDirection: "row", gap: espaco.md, paddingHorizontal: espaco.md, paddingVertical: espaco.sm, backgroundColor: t.superficieAlt, borderTopLeftRadius: raio.md, borderTopRightRadius: raio.md }}>
        {colunas.map((c) => <View key={c.titulo} style={{ flex: c.flex ?? 1, alignItems: c.alinharDireita ? "flex-end" : "flex-start" }}><Texto variante="rotulo" cor="textoSuave">{c.titulo}</Texto></View>)}
      </View>
      {linhas.map((l, i) => linha(l, colunas.map((c) => (
        <View key={c.titulo} style={{ flex: c.flex ?? 1, alignItems: c.alinharDireita ? "flex-end" : "flex-start" }}>{c.celula(l)}</View>
      )), i >= 0))}
    </Superficie>
  );
}

export function Paginador({ pagina, tamanho, total, onMudar }: { pagina: number; tamanho: number; total: number; onMudar: (p: number) => void }) {
  const paginas = Math.max(1, Math.ceil(total / tamanho));
  if (paginas <= 1) return <Texto variante="legenda" cor="textoSuave">{total} {total === 1 ? "registro" : "registros"}</Texto>;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.md, flexWrap: "wrap" }}>
      <Botao rotulo="Anterior" variante="secundario" desabilitado={pagina <= 1} onPress={() => onMudar(pagina - 1)} />
      <Texto cor="textoSuave">Página {pagina} de {paginas} · {total} registros</Texto>
      <Botao rotulo="Próxima" variante="secundario" desabilitado={pagina >= paginas} onPress={() => onMudar(pagina + 1)} />
    </View>
  );
}

/** Rótulo + valor em uma linha de ficha. */
export function Dado({ rotulo, valor }: { rotulo: string; valor?: string | null }) {
  return (
    <View style={{ gap: 2, minWidth: 160, flexGrow: 1, flexBasis: 200 }}>
      <Texto variante="legenda" cor="textoSuave">{rotulo}</Texto>
      <Texto>{valor?.trim() ? valor : "Não informado"}</Texto>
    </View>
  );
}

export const Linha = ({ children, gap = espaco.md }: { children: ReactNode; gap?: number }) => (
  <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "flex-end", gap }}>{children}</View>
);

// ---- seletores (SmartSelect) ----
export type Opcao = SmartSelectOption | null;
const TAM = 20;

/** Select dentro de contêiner em linha (o SmartSelect dimensiona por flex-basis). */
export function Escolha({ rotulo, valor, onChange, buscar, obrigatorio, desabilitado, buscavel = true, placeholder }: {
  rotulo: string; valor: Opcao; onChange: (o: SmartSelectOption) => void; buscar: (page: number, q: string) => Promise<SmartSelectOption[]>;
  obrigatorio?: boolean; desabilitado?: boolean; buscavel?: boolean; placeholder?: string;
}) {
  return (
    <View style={{ flexDirection: "row", flexGrow: 1 }}>
      <Select label={rotulo} selectedId={valor?.id ?? ""} selectedItem={valor} onSelect={(_, o) => onChange(o)} fetchItems={buscar}
        required={obrigatorio} disabled={desabilitado} searchable={buscavel} pageSize={TAM} placeholder={placeholder} />
    </View>
  );
}

export const buscaSeries = async (page: number, q: string) =>
  ((await listarSeries(q, page)).items ?? []).map((s) => ({ id: s.id!, name: s.nome ?? "" }));
export const buscaAlunos = async (page: number, q: string) =>
  ((await listarAlunos({ q, page, pageSize: TAM })).items ?? []).map((a) => ({ id: a.id!, name: a.nome ?? "" }));
export const buscaTurmas = (anoLetivoId?: number, arquivada = false) => async (page: number, q: string) =>
  ((await listarTurmas({ anoLetivoId, arquivada, q, page, pageSize: TAM })).items ?? []).map((t) => ({ id: t.id!, name: t.nomeExibido ?? "" }));
export const buscaLista = (nomes: readonly string[]) => async (page: number, q: string): Promise<SmartSelectOption[]> => {
  const n = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  return nomes.map((name, id) => ({ id, name })).filter((o) => n(o.name).includes(n(q))).slice((page - 1) * TAM, page * TAM);
};

/** Ano letivo escolhido (começa no mais recente). */
export function useAnoLetivo() {
  const { dados, erro, recarregar } = useCarga((s) => listarAnos(s), []);
  const [escolha, setEscolha] = useState<AnoLetivo | null>(null);
  const anos = (dados?.items ?? []).slice().sort((a, b) => (b.ano ?? 0) - (a.ano ?? 0));
  const ano = escolha ?? anos[0] ?? null;
  return { ano, anos, escolher: setEscolha, carregando: dados === null && !erro, erro, recarregar };
}
export function SeletorAno({ ano, anos, onChange }: { ano: AnoLetivo | null; anos: readonly AnoLetivo[]; onChange: (a: AnoLetivo) => void }) {
  return (
    <Escolha rotulo="Ano letivo" valor={ano ? { id: ano.id!, name: String(ano.ano) } : null} buscavel={false}
      buscar={async (page) => (page > 1 ? [] : anos.slice(0, TAM).map((a) => ({ id: a.id!, name: String(a.ano) })))}
      onChange={(o) => { const a = anos.find((x) => x.id === o.id); if (a) onChange(a); }} />
  );
}

/** Baixa o CSV de um endpoint de exportação e avisa o resultado. */
export function useExportar() {
  const toast = useToast();
  const [ocupado, setOcupado] = useState(false);
  const exportar = async (nome: string, buscar: () => Promise<string>) => {
    setOcupado(true);
    try { await salvarArquivo(nome, await buscar()); toast("Arquivo gerado.", "sucesso"); }
    catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(false); }
  };
  return { ocupado, exportar };
}
