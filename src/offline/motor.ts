// Motor de sincronização do professor: grava primeiro no aparelho, envia em lote idempotente, reenvia com backoff, puxa o delta.
// Regra de ouro: nenhum lançamento some sem o professor saber. Só sai da fila quando o servidor confirma (aceito/duplicado) ou quando o professor descarta.
import { AppState } from "react-native";
import NetInfo from "@react-native-community/netinfo";
import { randomUUID } from "expo-crypto";
import { avisosDeSync, deltaAlunos, deltaAvaliacoes, deltaTurmas, enviarLote } from "@/api/sync";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { marcarSincronizado } from "@/seguranca/cofre";
import { banco } from "./banco";
import {
  aplicarResultado, chaveDoAlvo, deslocamentoDoRelogio, horaDoLancamento, mesclar, recuperarEnviados, resumir, selecionarLote, substituir, voltarParaFila,
  type CorpoSync, type ItemFila, type Resumo, type TipoEscrita,
} from "./regras";

export interface Estado {
  ativo: boolean;
  carregado: boolean;
  itens: ItemFila[];
  sincronizando: boolean;
  ultimaSync: number | null;
  /** Último erro de envio/sincronização em texto para o professor (sem dado pessoal). */
  erro: string | null;
}
const inicial: Estado = { ativo: false, carregado: false, itens: [], sincronizando: false, ultimaSync: null, erro: null };
let estado: Estado = inicial;
const ouvintes = new Set<() => void>();
const definir = (p: Partial<Estado>) => { estado = { ...estado, ...p }; ouvintes.forEach((f) => f()); };
export const assinar = (f: () => void) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; };
export const lerEstado = () => estado;
export const resumo = (): Resumo => resumir(estado.itens);

let usuarioId = 0;
let deslocamento: number | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let emVoo: Promise<void> | null = null;
let refazer = false;
let desligar: (() => void)[] = [];
/** Avisos que o professor já dispensou ("entendi"), para não voltarem do servidor. */
const DISPENSADOS = "avisosDispensados";

async function persistir(i: ItemFila) { await banco.filaGravar(i); }
const trocar = (i: ItemFila | null, id: string) => definir({ itens: i ? estado.itens.map((x) => (x.id === id ? i : x)) : estado.itens.filter((x) => x.id !== id) });

// ---------- ciclo de vida ----------
/** Ao entrar na área do professor. Recupera a fila (inclusive o que ficou "enviado" numa queda) e liga reconexão automática. */
export async function iniciar(uid: number): Promise<void> {
  if (estado.ativo && usuarioId === uid) return;
  parar();
  usuarioId = uid;
  const [todos, ultima, desl] = await Promise.all([banco.filaListar(), banco.metaLer("ultimaSync"), banco.metaLer("deslocamento")]);
  deslocamento = desl === null ? null : Number(desl);
  const meus = recuperarEnviados(todos.filter((i) => i.usuarioId === uid));
  for (const i of meus) await persistir(i);
  definir({ ativo: true, carregado: true, itens: meus, ultimaSync: ultima ? Number(ultima) : null, erro: null });
  desligar = [
    NetInfo.addEventListener((s) => { if (s.isConnected !== false) void sincronizar(); }),
    ((a) => () => a.remove())(AppState.addEventListener("change", (s) => { if (s === "active") void sincronizar(); })),
  ];
  void sincronizar();
}
export function parar() {
  desligar.forEach((f) => f()); desligar = [];
  if (timer) clearTimeout(timer);
  timer = null; usuarioId = 0;
  definir({ ...inicial });
}
export const temPendentes = async (): Promise<boolean> => (await banco.filaListar()).some((i) => !i.remoto);
export const quantosNaoEnviados = (): number => resumo().total;

// ---------- escrever ----------
export interface Lancamento { tipo: TipoEscrita; alvo: string; corpo: CorpoSync; rotulo: string; detalhe?: string; rota: string }
export type Registro = { onde: "aparelho" } | { onde: "servidor" };

/** Rejeição ou conflito devolvido na hora (web, sem fila local). */
export class LancamentoRecusado extends Error {}

/**
 * Grava no aparelho e devolve na hora (a tela nunca espera a rede); o envio roda em segundo plano.
 * Sem banco local (web): envia agora e só devolve quando o servidor confirma; se falhar, lança erro e a tela mantém o dado.
 */
export async function registrar(l: Lancamento): Promise<Registro> {
  if (banco.persistente && !estado.ativo) throw new Error("A fila offline não está ativa.");
  const item: ItemFila = {
    id: randomUUID(), usuarioId, tipo: l.tipo, alvo: l.alvo, clientUpdatedAtUtc: horaDoLancamento(Date.now(), deslocamento),
    estado: "pendente", tentativas: 0, proxima: 0, corpo: l.corpo, rotulo: l.rotulo, detalhe: l.detalhe, rota: l.rota,
  };
  if (!banco.persistente) {
    const r = (await enviarLote([{ ...l.corpo, id: item.id, tipo: l.tipo, clientUpdatedAtUtc: item.clientUpdatedAtUtc }])).itens?.[0];
    if (!r || aplicarResultado(item, r, Date.now()) !== null) throw new LancamentoRecusado(r?.motivo || "O servidor não confirmou o lançamento.");
    return { onde: "servidor" };
  }
  const antes = estado.itens;
  const depois = substituir(antes, item);
  // grava o novo e remove o substituído no disco ANTES de mexer na tela; se o disco falhar, o erro volta ao professor.
  await persistir(item);
  for (const velho of antes.filter((x) => !depois.includes(x))) await banco.filaRemover(velho.id);
  definir({ itens: depois });
  void sincronizar();
  return { onde: "aparelho" };
}

export const lancamentosPorAlvo = (prefixo: string): ItemFila[] => estado.itens.filter((i) => i.alvo.startsWith(prefixo) && !i.remoto);

// ---------- ações do professor sobre itens ----------
export async function descartar(id: string) {
  const i = estado.itens.find((x) => x.id === id);
  if (!i) return;
  if (i.remoto || i.estado === "conflito") await dispensar(id);
  await banco.filaRemover(id);
  trocar(null, id);
}
async function dispensar(id: string) {
  const lista = JSON.parse((await banco.metaLer(DISPENSADOS)) ?? "[]") as string[];
  await banco.metaGravar(DISPENSADOS, JSON.stringify([...lista, id].slice(-200)));
}
/** Rejeitado por motivo que passa (relógio acertado, período reaberto, vínculo corrigido): tenta de novo, mesmo id. */
export async function reenviar(id: string) { await reabrir(id, false); }
/** Conflito: o professor decide lançar de novo; vira o lançamento mais recente, com a versão atual do servidor como base. */
export async function lancarDeNovo(id: string) { await reabrir(id, true); }
async function reabrir(id: string, novaHora: boolean) {
  const i = estado.itens.find((x) => x.id === id);
  if (!i || i.remoto) return;
  const novo: ItemFila = {
    ...i, estado: "pendente", tentativas: 0, proxima: 0, motivo: undefined,
    clientUpdatedAtUtc: novaHora ? horaDoLancamento(Date.now(), deslocamento) : i.clientUpdatedAtUtc,
    corpo: i.tipo === "Nota" && i.versaoServidor != null ? { ...i.corpo, versaoBase: i.versaoServidor } : i.corpo,
  };
  await persistir(novo); trocar(novo, id); void sincronizar();
}

// ---------- sincronizar ----------
/** Um ciclo por vez (chamadas simultâneas esperam o mesmo): envia a fila, busca avisos e deltas. Seguro de chamar a qualquer momento. */
export function sincronizar(): Promise<void> {
  if (!estado.ativo) return Promise.resolve();
  // pedido durante um ciclo em andamento: o ciclo repete ao terminar (o item novo não pode esperar o próximo gatilho)
  if (emVoo) { refazer = true; return emVoo; }
  emVoo = (async () => { do { refazer = false; await ciclo(); } while (refazer && estado.ativo); })()
    .finally(() => { emVoo = null; definir({ sincronizando: false }); agendar(); });
  return emVoo;
}

async function ciclo() {
  definir({ sincronizando: true });
  try {
    await esvaziarFila();
    await avisos();
    await deltas();
    const agora = Date.now();
    await Promise.all([banco.metaGravar("ultimaSync", String(agora)), marcarSincronizado(agora).catch(() => {})]);
    definir({ ultimaSync: agora, erro: null });
  } catch (e) {
    definir({ erro: e instanceof ErroApi && e.semConexao ? "Sem conexão. Seus lançamentos continuam salvos no aparelho." : mensagemDeErro(e) });
  }
}

async function esvaziarFila() {
  for (;;) {
    const lote = selecionarLote(estado.itens, Date.now());
    if (lote.length === 0) return;
    // marca "enviado" no disco antes da chamada: se o app cair agora, a recuperação reenvia (idempotente)
    const enviados = lote.map((i) => ({ ...i, estado: "enviado" as const }));
    for (const i of enviados) { await persistir(i); trocar(i, i.id); }
    const t0 = Date.now();
    let resp;
    try {
      resp = await enviarLote(enviados.map((i) => ({ ...i.corpo, id: i.id, tipo: i.tipo, clientUpdatedAtUtc: i.clientUpdatedAtUtc })));
    } catch (e) {
      const motivo = e instanceof ErroApi && e.semConexao ? undefined : mensagemDeErro(e);
      for (const i of enviados) { const v = voltarParaFila(i, motivo, Date.now()); await persistir(v); trocar(v, i.id); }
      throw e;
    }
    if (resp.servidorEmUtc) {
      deslocamento = deslocamentoDoRelogio(resp.servidorEmUtc, (t0 + Date.now()) / 2);
      void banco.metaGravar("deslocamento", String(deslocamento));
    }
    const porId = new Map((resp.itens ?? []).map((r) => [r.id, r]));
    for (const i of enviados) {
      const r = porId.get(i.id);
      const novo = r ? aplicarResultado(i, r, Date.now()) : voltarParaFila(i, "O servidor não respondeu a este item.", Date.now());
      if (novo) { await persistir(novo); trocar(novo, i.id); } else { await banco.filaRemover(i.id); trocar(null, i.id); }
    }
    if (!resp.itens?.length) throw new Error("Resposta vazia do servidor.");
  }
}

/** Conflitos de outros aparelhos (e de envios que não chegaram a ser vistos aqui) viram aviso local. */
async function avisos() {
  const dispensados = new Set(JSON.parse((await banco.metaLer(DISPENSADOS)) ?? "[]") as string[]);
  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const r = await avisosDeSync(desde, 1);
  for (const a of r.items ?? []) {
    if (!a.id || dispensados.has(a.id) || estado.itens.some((i) => i.id === a.id)) continue;
    const item: ItemFila = {
      id: a.id, usuarioId, tipo: a.tipo ?? "Nota", alvo: `aviso:${a.id}`, clientUpdatedAtUtc: a.clientUpdatedAtUtc ?? new Date().toISOString(), estado: "conflito",
      tentativas: 0, proxima: Number.MAX_SAFE_INTEGER, corpo: {}, motivo: a.motivo ?? "Outra pessoa alterou o mesmo dado.", remoto: true,
      rotulo: a.tipo === "Chamada" ? "Chamada" : a.tipo === "Conteudo" ? "Conteúdo da aula" : "Nota", rota: "/professor/pendentes",
    };
    await persistir(item); definir({ itens: [...estado.itens, item] });
  }
}

interface Pagina<T> { items?: T[] | null; total?: number; pageSize?: number }
async function puxar<T>(tipo: string, buscar: (desde: string | null, p: number) => Promise<{ proximoDesdeUtc?: string; alteracoes?: Pagina<T> }>, chave: (x: T) => string | number) {
  const desde = await banco.metaLer(`cursor:${tipo}`);
  let atual = (await banco.cacheLer<T[]>(`delta:${tipo}`)) ?? [];
  if (desde === null) atual = [];
  let proximo: string | undefined;
  for (let p = 1; ; p++) {
    const r = await buscar(desde, p);
    proximo = r.proximoDesdeUtc ?? proximo;
    const itens = r.alteracoes?.items ?? [];
    atual = mesclar(atual, itens, chave);
    if (itens.length === 0 || p * (r.alteracoes?.pageSize ?? 100) >= (r.alteracoes?.total ?? 0)) break;
  }
  // o cursor só avança depois de gravar o cache: queda no meio = repete o delta (inofensivo)
  await banco.cacheGravar(`delta:${tipo}`, atual);
  if (proximo) await banco.metaGravar(`cursor:${tipo}`, proximo);
}
async function deltas() {
  if (!banco.persistente) return;
  await puxar("turmas", deltaTurmas, (t) => t.id!);
  await puxar("alunos", deltaAlunos, (a) => a.matriculaId!);
  await puxar("avaliacoes", deltaAvaliacoes, (a) => a.id!);
}

function agendar() {
  if (timer) clearTimeout(timer);
  timer = null;
  const prox = estado.itens.filter((i) => i.estado === "pendente").map((i) => i.proxima).sort((a, b) => a - b)[0];
  if (prox === undefined || !estado.ativo) return;
  timer = setTimeout(() => void sincronizar(), Math.max(1_000, prox - Date.now()));
}

// ---------- leitura com cache (telas do professor) ----------
/** Carrega online e guarda no aparelho; sem conexão, devolve o que foi visto por último (nunca inventa). */
export async function lerComCache<T>(chave: string, carregar: () => Promise<T>): Promise<T> {
  try {
    const v = await carregar();
    if (banco.persistente) void banco.cacheGravar(`tela:${chave}`, v).catch(() => {});
    return v;
  } catch (e) {
    if (e instanceof ErroApi && e.semConexao && banco.persistente) {
      const c = await banco.cacheLer<T>(`tela:${chave}`);
      if (c !== undefined) return c;
    }
    throw e;
  }
}
export const cacheDeAlunos = async (turmaId: number) =>
  ((await banco.cacheLer<{ turmaId: number; matriculaId: number; nome: string; fim?: string | null }[]>("delta:alunos")) ?? []).filter((a) => a.turmaId === turmaId && !a.fim);
export { chaveDoAlvo };
/** Aulas do dia vistas por último (para abrir a chamada sem rede). */
export const aulasDoDiaEmCache = <T,>(data: string) => banco.cacheLer<T[]>(`tela:hoje:${data}`);
