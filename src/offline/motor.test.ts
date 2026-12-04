/* eslint-disable import/first -- vi.mock precisa vir antes dos imports reais */
// Simulação dos cenários de campo com o servidor e o disco falsos (em memória). Não substitui teste em aparelho.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ItemFila } from "./regras";

const { ErroRede } = vi.hoisted(() => ({ ErroRede: class ErroRede extends Error { status = 0; semConexao = true; } }));
const disco = vi.hoisted(() => ({ fila: new Map<string, unknown>(), meta: new Map<string, string>(), cache: new Map<string, unknown>() }));
const servidor = vi.hoisted(() => ({
  online: true, relogio: Date.now(), aceitos: new Set<string>(), recebidos: [] as { id: string; clientUpdatedAtUtc: string }[],
  decidir: (_i: { id: string }): { resultado: string; motivo?: string } => ({ resultado: "Aceito" }),
  cairDepoisDeAplicar: false,
}));

vi.mock("react-native", () => ({ AppState: { addEventListener: () => ({ remove() {} }) } }));
vi.mock("@react-native-community/netinfo", () => ({ default: { addEventListener: () => () => {} } }));
let seq = 0;
vi.mock("expo-crypto", () => ({ randomUUID: () => `id-${++seq}` }));
vi.mock("@/seguranca/cofre", () => ({ marcarSincronizado: async () => {} }));
vi.mock("@/api/client", () => ({ ErroApi: ErroRede, mensagemDeErro: () => "erro" }));
vi.mock("./banco", () => ({
  banco: {
    persistente: true,
    filaListar: async () => [...disco.fila.values()],
    filaGravar: async (i: ItemFila) => { disco.fila.set(i.id, structuredClone(i)); },
    filaRemover: async (id: string) => { disco.fila.delete(id); },
    cacheLer: async (k: string) => disco.cache.get(k),
    cacheGravar: async (k: string, v: unknown) => { disco.cache.set(k, v); },
    metaLer: async (k: string) => disco.meta.get(k) ?? null,
    metaGravar: async (k: string, v: string) => { disco.meta.set(k, v); },
    limparLeitura: async () => {},
  },
}));
vi.mock("@/api/sync", () => {
  const delta = async () => { if (!servidor.online) throw new ErroRede("x"); return { proximoDesdeUtc: "2026-12-03T00:00:00Z", alteracoes: { items: [], total: 0, pageSize: 100 } }; };
  return {
    enviarLote: async (itens: { id: string; clientUpdatedAtUtc: string }[]) => {
      if (!servidor.online) throw new ErroRede("sem rede");
      const itensResp = itens.map((i) => {
        servidor.recebidos.push(i);
        if (servidor.aceitos.has(i.id)) return { id: i.id, resultado: "Duplicado" };
        const d = servidor.decidir(i);
        if (d.resultado === "Aceito") servidor.aceitos.add(i.id);
        return { id: i.id, ...d };
      });
      if (servidor.cairDepoisDeAplicar) { servidor.cairDepoisDeAplicar = false; throw new ErroRede("caiu depois de aplicar"); }
      return { itens: itensResp, servidorEmUtc: new Date(servidor.relogio).toISOString() };
    },
    avisosDeSync: async () => ({ items: [] }),
    deltaTurmas: delta, deltaAlunos: delta, deltaAvaliacoes: delta,
  };
});

import { aplicarResultado } from "./regras";
import { assinar, descartar, iniciar, lerEstado, lancarDeNovo, parar, registrar, reenviar, sincronizar } from "./motor";

const nota = (m: number, valor = 8) => registrar({ tipo: "Nota", alvo: `nota:1:${m}`, rota: "/x", rotulo: "Nota", corpo: { avaliacaoId: 1, matriculaId: m, valor, versaoBase: null } });
const reiniciar = async () => { parar(); await iniciar(7); await sincronizar(); };

beforeEach(async () => {
  disco.fila.clear(); disco.meta.clear(); disco.cache.clear();
  Object.assign(servidor, { online: true, relogio: Date.now(), cairDepoisDeAplicar: false, decidir: () => ({ resultado: "Aceito" }) });
  servidor.aceitos.clear(); servidor.recebidos.length = 0;
  parar(); await iniciar(7);
});

describe("cenários de campo (simulados)", () => {
  it("online: grava, envia e a fila esvazia", async () => {
    await nota(10); await sincronizar();
    expect(lerEstado().itens).toHaveLength(0);
    expect(disco.fila.size).toBe(0);
    expect(servidor.aceitos.size).toBe(1);
  });

  it("modo avião: lançamentos ficam salvos no disco e nada se perde", async () => {
    servidor.online = false;
    await nota(10); await nota(11); await sincronizar();
    expect(lerEstado().itens.map((i) => i.estado)).toEqual(["pendente", "pendente"]);
    expect(disco.fila.size).toBe(2);
    expect(lerEstado().erro).toMatch(/Sem conexão/);
  });

  it("reconexão: o que ficou pendente sobe sozinho num lote", async () => {
    servidor.online = false;
    await nota(10); await sincronizar();
    servidor.online = true;
    const f = lerEstado().itens[0]!; disco.fila.set(f.id, { ...f, proxima: 0 }); // fim do backoff
    await reiniciar();
    expect(lerEstado().itens).toHaveLength(0);
    expect(servidor.aceitos.size).toBe(1);
  });

  it("queda no meio do envio: o servidor aplicou mas a resposta se perdeu; reenviar não duplica", async () => {
    servidor.cairDepoisDeAplicar = true;
    await nota(10); await sincronizar();
    expect(servidor.aceitos.size).toBe(1);
    expect(lerEstado().itens).toHaveLength(1); // ainda na fila: sem confirmação, não some
    await reiniciar(); // app reaberto: o "enviado" volta a pendente
    const id = [...servidor.aceitos][0];
    const f = disco.fila.get(id!) as ItemFila | undefined;
    if (f) disco.fila.set(id!, { ...f, proxima: 0 });
    await reiniciar();
    expect(servidor.aceitos.size).toBe(1); // nunca duas vezes
    expect(lerEstado().itens).toHaveLength(0);
  });

  it("app morto com item 'enviado' no disco: recupera como pendente e reenvia", async () => {
    await nota(10);
    const f = lerEstado().itens[0] ?? ([...disco.fila.values()][0] as ItemFila);
    parar();
    disco.fila.set(f.id, { ...f, estado: "enviado" });
    await iniciar(7); await sincronizar();
    expect(lerEstado().itens).toHaveLength(0);
    expect(servidor.aceitos.size).toBe(1);
  });

  it("período fechado enquanto offline: rejeitado fica visível com o motivo, não some", async () => {
    servidor.decidir = () => ({ resultado: "Rejeitado", motivo: "O período Bimestre 1 está fechado." });
    await nota(10); await sincronizar();
    const i = lerEstado().itens[0]!;
    expect([i.estado, i.motivo]).toEqual(["rejeitado", "O período Bimestre 1 está fechado."]);
    expect(disco.fila.size).toBe(1);
    await sincronizar(); // não reenvia sozinho
    expect(servidor.recebidos).toHaveLength(1);
    servidor.decidir = () => ({ resultado: "Aceito" }); // reaberto
    await reenviar(i.id); await sincronizar();
    expect(lerEstado().itens).toHaveLength(0);
  });

  it("conflito: avisa; 'lançar de novo' usa a versão do servidor como base", async () => {
    servidor.decidir = () => ({ resultado: "Conflito", motivo: "A secretaria alterou esta nota para 5." });
    await nota(10); await sincronizar();
    const i = lerEstado().itens[0]!;
    expect(i.estado).toBe("conflito");
    disco.fila.set(i.id, { ...i, versaoServidor: 4 });
    await reiniciar();
    servidor.decidir = () => ({ resultado: "Aceito" });
    await lancarDeNovo(i.id); await sincronizar();
    expect(lerEstado().itens).toHaveLength(0);
  });

  it("descartar só acontece por ação do professor", async () => {
    servidor.online = false;
    await nota(10); await sincronizar();
    const i = lerEstado().itens[0]!;
    await descartar(i.id);
    expect(lerEstado().itens).toHaveLength(0);
    expect(disco.fila.size).toBe(0);
  });

  it("relógio do aparelho errado: depois de falar com o servidor, a hora do lançamento é corrigida", async () => {
    servidor.relogio = Date.now() + 3_600_000; // servidor 1 h à frente do aparelho
    await nota(10); await sincronizar(); // aprende o deslocamento
    await nota(11); await sincronizar();
    const [a, b] = servidor.recebidos;
    expect(Date.parse(b!.clientUpdatedAtUtc) - Date.parse(a!.clientUpdatedAtUtc)).toBeGreaterThan(3_000_000);
  });

  it("duas edições da mesma nota antes de enviar viram um item só", async () => {
    servidor.online = false;
    await nota(10, 5); await nota(10, 9);
    expect(lerEstado().itens).toHaveLength(1);
    expect(lerEstado().itens[0]!.corpo.valor).toBe(9);
    expect(disco.fila.size).toBe(1);
  });

  it("resposta fora do esperado nunca descarta", () => {
    expect(aplicarResultado({} as ItemFila, {}, 0)).not.toBeNull();
    void assinar;
  });
});
