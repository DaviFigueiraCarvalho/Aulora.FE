import { describe, expect, it } from "vitest";
import { aplicarResultado, backoff, chaveDoAlvo, classificarRejeicao, mesclar, deslocamentoDoRelogio, horaDoLancamento, recuperarEnviados, resumir, selecionarLote, substituir, textoDoIndicador, voltarParaFila, type ItemFila } from "./regras";

const item = (o: Partial<ItemFila> = {}): ItemFila => ({
  id: "a", usuarioId: 1, tipo: "Nota", alvo: chaveDoAlvo.nota(1, 2), clientUpdatedAtUtc: "2026-12-03T10:00:00.000Z", estado: "pendente",
  tentativas: 0, proxima: 0, corpo: { avaliacaoId: 1, matriculaId: 2, valor: 7, versaoBase: 3 }, rotulo: "Nota", rota: "/", ...o,
});

describe("fila offline", () => {
  it("backoff dobra e tem teto", () => {
    expect([1, 2, 3].map(backoff)).toEqual([2000, 4000, 8000]);
    expect(backoff(40)).toBe(300_000);
  });
  it("lote: só pendentes vencidos, em ordem do lançamento, no máximo 200", () => {
    const itens = Array.from({ length: 250 }, (_, i) => item({ id: `i${i}`, clientUpdatedAtUtc: `2026-12-03T10:${String(i % 60).padStart(2, "0")}:${String(Math.floor(i / 60)).padStart(2, "0")}.000Z` }));
    expect(selecionarLote(itens, 10)).toHaveLength(200);
    const l = selecionarLote([item({ id: "b", clientUpdatedAtUtc: "2026-12-03T11:00:00.000Z" }), item({ id: "a" }), item({ id: "c", proxima: 99 }), item({ id: "d", estado: "rejeitado" }), item({ id: "e", estado: "enviado" })], 10);
    expect(l.map((i) => i.id)).toEqual(["a", "b"]);
  });
  it("aceito e duplicado confirmam (saem); conflito e rejeitado ficam com motivo", () => {
    expect(aplicarResultado(item(), { resultado: "Aceito" }, 0)).toBeNull();
    expect(aplicarResultado(item(), { resultado: "Duplicado" }, 0)).toBeNull();
    const c = aplicarResultado(item(), { resultado: "Conflito", motivo: "A secretaria alterou", versaoServidor: 5, valorServidor: 8 }, 0)!;
    expect([c.estado, c.motivo, c.versaoServidor]).toEqual(["conflito", "A secretaria alterou", 5]);
    expect(aplicarResultado(item(), { resultado: "Rejeitado", motivo: "Período fechado." }, 0)!.estado).toBe("rejeitado");
  });
  it("resposta desconhecida nunca descarta o item", () => {
    expect(aplicarResultado(item(), {}, 1000)!.estado).toBe("pendente");
  });
  it("falha de rede mantém o item e adia", () => {
    const r = voltarParaFila(item(), "Sem conexão", 1000);
    expect([r.estado, r.tentativas, r.proxima]).toEqual(["pendente", 1, 3000]);
  });
  it("queda no meio do envio: enviado volta a pendente", () => {
    expect(recuperarEnviados([item({ estado: "enviado", proxima: 9 }), item({ id: "z", estado: "conflito" })]).map((i) => i.estado)).toEqual(["pendente", "conflito"]);
  });
  it("novo lançamento no mesmo alvo substitui e herda a versão base", () => {
    const f = substituir([item({ corpo: { avaliacaoId: 1, matriculaId: 2, valor: 7, versaoBase: 3 } })], item({ id: "n", corpo: { avaliacaoId: 1, matriculaId: 2, valor: 9, versaoBase: 4 } }));
    expect(f).toHaveLength(1);
    expect([f[0]!.id, f[0]!.corpo.valor, f[0]!.corpo.versaoBase]).toEqual(["n", 9, 3]);
  });
  it("após conflito, a base passa a ser a versão do servidor", () => {
    const f = substituir([item({ estado: "conflito", versaoServidor: 6 })], item({ id: "n" }));
    expect(f[0]!.corpo.versaoBase).toBe(6);
  });
  it("item em envio não é substituído (vira outro item)", () => {
    expect(substituir([item({ estado: "enviado" })], item({ id: "n" }))).toHaveLength(2);
  });
  it("classifica rejeições", () => {
    expect(classificarRejeicao("O período Bimestre 1 está fechado.")).toBe("periodo-fechado");
    expect(classificarRejeicao("Você não leciona esta disciplina.")).toBe("sem-permissao");
    expect(classificarRejeicao("O relógio do aparelho está adiantado")).toBe("relogio");
    expect(classificarRejeicao("Nota fora da escala")).toBe("invalido");
  });
  it("relógio errado: usa o deslocamento do servidor; desvio pequeno é ignorado", () => {
    const aparelho = Date.parse("2026-12-03T10:00:00Z");
    const d = deslocamentoDoRelogio("2026-12-03T10:30:00Z", aparelho);
    expect(horaDoLancamento(aparelho, d)).toBe("2026-12-03T10:30:00.000Z");
    expect(horaDoLancamento(aparelho, 1000)).toBe("2026-12-03T10:00:00.000Z");
    expect(horaDoLancamento(aparelho, null)).toBe("2026-12-03T10:00:00.000Z");
  });
  it("indicador", () => {
    expect(textoDoIndicador(resumir([]), true, false)).toBe("Tudo enviado");
    expect(textoDoIndicador(resumir([item()]), false, false)).toBe("1 pendente · sem rede");
    expect(textoDoIndicador(resumir([item(), item({ estado: "rejeitado" })]), true, false)).toBe("1 lançamento precisa de atenção");
  });
});

describe("delta", () => {
  it("mescla por chave e é idempotente", () => {
    const a = [{ id: 1, n: "a" }, { id: 2, n: "b" }];
    const d = [{ id: 2, n: "B" }, { id: 3, n: "c" }];
    const r = mesclar(a, d, (x) => x.id);
    expect(r).toEqual([{ id: 1, n: "a" }, { id: 2, n: "B" }, { id: 3, n: "c" }]);
    expect(mesclar(r, d, (x) => x.id)).toEqual(r);
  });
});
