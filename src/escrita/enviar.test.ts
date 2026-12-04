import { afterEach, describe, expect, it, vi } from "vitest";
import { enviarEscrita, ligarDespacho } from "./enviar";

vi.mock("expo-crypto", () => ({ randomUUID: () => crypto.randomUUID() }));

afterEach(() => ligarDespacho(null));

describe("enviarEscrita", () => {
  it("executa direto e gera id GUID de cliente", async () => {
    const executar = vi.fn(async () => 7);
    let visto = "";
    ligarDespacho(async (e) => { visto = e.id; return e.executar(); });
    expect(await enviarEscrita("Nota", executar)).toBe(7);
    expect(visto).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-/);
  });
  it("sem fila, passa direto", async () => expect(await enviarEscrita("Chamada", async () => "ok")).toBe("ok"));
  it("a fila da Fase 7 intercepta sem executar", async () => {
    const executar = vi.fn(async () => 1);
    ligarDespacho(async () => "enfileirado" as never);
    expect(await enviarEscrita("Conteudo", executar)).toBe("enfileirado");
    expect(executar).not.toHaveBeenCalled();
  });
});
