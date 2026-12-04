// Regras PURAS da fila offline (sem React, sem expo): estados, backoff, lote, substituição, classificação de rejeição, relógio.
// O servidor decide (aceito, duplicado, conflito, rejeitado); aqui só guardamos, reenviamos com segurança e explicamos.
import type { components } from "@/api/schema";

type S = components["schemas"];
export type TipoEscrita = "Chamada" | "Nota" | "Conteudo";
/** Ciclo: pendente → enviado → (confirmado = sai da fila) | conflito | rejeitado. */
export type EstadoItem = "pendente" | "enviado" | "conflito" | "rejeitado";

/** Corpo do item no contrato de `/sync/lotes`, sem os campos que a fila controla. */
export type CorpoSync = Omit<S["SyncItemRequest"], "id" | "tipo" | "clientUpdatedAtUtc">;

export interface ItemFila {
  /** GUID gerado no aparelho: é o `id` do item no servidor (idempotência). */
  id: string;
  usuarioId: number;
  tipo: TipoEscrita;
  /** Identifica o dado alvo (ex.: `nota:12:55`); um novo lançamento no mesmo alvo substitui o anterior ainda não confirmado. */
  alvo: string;
  clientUpdatedAtUtc: string;
  estado: EstadoItem;
  /** Por que está em conflito/rejeitado, ou o último erro de envio (rede, servidor). */
  motivo?: string;
  tentativas: number;
  /** Não tentar antes disto (ms). */
  proxima: number;
  corpo: CorpoSync;
  /** Texto humano do que foi lançado (ex.: "Chamada · 7º A · 03/12"). */
  rotulo: string;
  detalhe?: string;
  /** Tela onde o professor corrige. */
  rota: string;
  /** Estado da nota no servidor após conflito (base do próximo lançamento). */
  versaoServidor?: number | null;
  valorServidor?: number | null;
  /** Aviso vindo de outro aparelho: não tem corpo para reenviar, só "entendi". */
  remoto?: boolean;
}

export const TAMANHO_LOTE = 200; // limite do contrato
const BACKOFF_BASE_MS = 2_000;
const BACKOFF_MAX_MS = 5 * 60_000;

/** 2 s, 4 s, 8 s… até 5 min. */
export const backoff = (tentativas: number): number => Math.min(BACKOFF_MAX_MS, BACKOFF_BASE_MS * 2 ** Math.max(0, tentativas - 1));

export const chaveDoAlvo = {
  nota: (avaliacaoId: number, matriculaId: number) => `nota:${avaliacaoId}:${matriculaId}`,
  chamada: (aulaId: number) => `chamada:${aulaId}`,
  conteudo: (aulaId: number) => `conteudo:${aulaId}`,
};

/** Itens prontos para enviar agora, na ordem em que o professor lançou (o servidor desempata por hora do aparelho). */
export function selecionarLote(itens: readonly ItemFila[], agora: number): ItemFila[] {
  return itens
    .filter((i) => i.estado === "pendente" && i.proxima <= agora && !i.remoto)
    .sort((a, b) => a.clientUpdatedAtUtc.localeCompare(b.clientUpdatedAtUtc))
    .slice(0, TAMANHO_LOTE);
}

export type Resultado = S["ResultadoSync"];
/** Aplica a resposta do servidor a um item. `null` = confirmado: sai da fila (o servidor já tem o dado). */
export function aplicarResultado(item: ItemFila, r: { resultado?: Resultado; motivo?: string | null; versaoServidor?: number | null; valorServidor?: number | null }, agora: number): ItemFila | null {
  switch (r.resultado) {
    case "Aceito":
    case "Duplicado":
      return null;
    case "Conflito":
      return { ...item, estado: "conflito", motivo: r.motivo ?? "O dado foi alterado por outra pessoa.", versaoServidor: r.versaoServidor ?? null, valorServidor: r.valorServidor ?? null, proxima: Number.MAX_SAFE_INTEGER };
    case "Rejeitado":
      return { ...item, estado: "rejeitado", motivo: r.motivo ?? "O servidor não aceitou este lançamento.", proxima: Number.MAX_SAFE_INTEGER };
    default:
      // Resposta sem resultado conhecido: nunca descarta; volta para a fila.
      return voltarParaFila(item, "Resposta inesperada do servidor.", agora);
  }
}

/** Falha de rede/servidor: o item continua na fila e tenta de novo com espera crescente. */
export function voltarParaFila(item: ItemFila, motivo: string | undefined, agora: number): ItemFila {
  const tentativas = item.tentativas + 1;
  return { ...item, estado: "pendente", tentativas, proxima: agora + backoff(tentativas), motivo };
}

/** Recuperação após queda no meio do envio: `enviado` sem resposta volta a `pendente` (reenviar é seguro: idempotente). */
export const recuperarEnviados = (itens: readonly ItemFila[]): ItemFila[] =>
  itens.map((i) => (i.estado === "enviado" ? { ...i, estado: "pendente", proxima: 0 } : i));

/** Novo lançamento no mesmo alvo troca o item ainda não confirmado (o professor viu o valor local e decidiu). Mantém a base de versão. */
export function substituir(fila: readonly ItemFila[], novo: ItemFila): ItemFila[] {
  const velho = fila.find((i) => i.alvo === novo.alvo && i.usuarioId === novo.usuarioId && i.estado !== "enviado");
  const base = velho ? { ...novo, corpo: { ...novo.corpo, versaoBase: novo.tipo === "Nota" ? (velho.versaoServidor ?? velho.corpo.versaoBase ?? novo.corpo.versaoBase ?? null) : novo.corpo.versaoBase } } : novo;
  return [...fila.filter((i) => i !== velho), base];
}

export type CategoriaRejeicao = "periodo-fechado" | "sem-permissao" | "relogio" | "invalido";
export const ROTULO_CATEGORIA: Record<CategoriaRejeicao, string> = {
  "periodo-fechado": "Período fechado", "sem-permissao": "Sem permissão", relogio: "Relógio do aparelho", invalido: "Dado inválido",
};
/** Só para explicar; a decisão é do servidor. */
export function classificarRejeicao(motivo: string | undefined): CategoriaRejeicao {
  const m = (motivo ?? "").toLowerCase();
  if (/fechad/.test(m)) return "periodo-fechado";
  if (/rel[óo]gio|data e a hora/.test(m)) return "relogio";
  if (/permiss|lecion|v[íi]nculo|acesso|n[ãa]o autorizad|professor da/.test(m)) return "sem-permissao";
  return "invalido";
}

/** Rejeição que passa sozinha ou com ação do professor, sem editar o dado: vale "Tentar de novo". */
export const podeReenviar = (c: CategoriaRejeicao) => c === "relogio" || c === "periodo-fechado" || c === "sem-permissao";

// ---- Relógio do aparelho errado ----
/** Diferença servidor − aparelho (ms), tirada da resposta do servidor. */
export const deslocamentoDoRelogio = (servidorEmUtc: string, aparelhoMs: number): number => Date.parse(servidorEmUtc) - aparelhoMs;
/** Hora do lançamento corrigida pelo deslocamento conhecido; sem deslocamento, usa o relógio do aparelho. Ignora desvio < 5 s. */
export function horaDoLancamento(aparelhoMs: number, deslocamento: number | null): string {
  const d = deslocamento !== null && Math.abs(deslocamento) >= 5_000 ? deslocamento : 0;
  return new Date(aparelhoMs + d).toISOString();
}

// ---- Resumo para o indicador ----
export interface Resumo { pendentes: number; atencao: number; total: number }
export function resumir(itens: readonly ItemFila[]): Resumo {
  const pendentes = itens.filter((i) => i.estado === "pendente" || i.estado === "enviado").length;
  const atencao = itens.filter((i) => i.estado === "conflito" || i.estado === "rejeitado").length;
  return { pendentes, atencao, total: pendentes + atencao };
}
export function textoDoIndicador(r: Resumo, online: boolean, sincronizando: boolean): string {
  const p = (n: number, s: string, pl: string) => `${n} ${n === 1 ? s : pl}`;
  if (r.atencao > 0) return `${p(r.atencao, "lançamento precisa de atenção", "lançamentos precisam de atenção")}`;
  if (r.pendentes > 0) return sincronizando ? `Enviando ${r.pendentes}…` : `${p(r.pendentes, "pendente", "pendentes")}${online ? "" : " · sem rede"}`;
  return online ? "Tudo enviado" : "Sem rede · nada pendente";
}

/** "agora", "há 5 min", "ontem às 14:30"… */
export function textoDaUltimaSync(ultima: number | null, agora: number): string {
  if (ultima === null) return "Ainda não sincronizou";
  const min = Math.floor((agora - ultima) / 60_000);
  if (min < 1) return "agora há pouco";
  if (min < 60) return `há ${min} min`;
  const d = new Date(ultima);
  const hh = `${d.getHours()}`.padStart(2, "0"), mm = `${d.getMinutes()}`.padStart(2, "0");
  const dias = Math.floor(min / 1440);
  return dias === 0 ? `hoje às ${hh}:${mm}` : dias === 1 ? `ontem às ${hh}:${mm}` : `${d.toLocaleDateString("pt-BR")} às ${hh}:${mm}`;
}

/** Mescla um delta no cache: o item novo substitui o de mesma chave. Reaplicar o mesmo delta é inofensivo. */
export function mesclar<T>(atual: readonly T[], alteracoes: readonly T[], chave: (x: T) => string | number): T[] {
  const m = new Map(atual.map((x) => [chave(x), x]));
  for (const a of alteracoes) m.set(chave(a), a);
  return [...m.values()];
}
