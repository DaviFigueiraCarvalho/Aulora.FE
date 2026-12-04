import { describe, expect, it } from "vitest";
import type { FuncaoEscopo } from "@/api/auth";
import { perfisDe, podeFazer } from "./permissoes";

const f = (funcao: FuncaoEscopo["funcao"], escopo: FuncaoEscopo["escopo"] = "Escola", escopoId: number | null = null): FuncaoEscopo => ({ funcao, escopo, escopoId });

describe("permissões (só visibilidade)", () => {
  it("perfis por função, do mais alto ao mais baixo; TI e Diretor viram Direção", () => {
    expect(perfisDe([f("Professor", "Turma", 1), f("Coordenador", "Segmento", 3)])).toEqual(["coordenacao", "professor"]);
    expect(perfisDe([f("TI")])).toEqual(["direcao"]);
    expect(perfisDe([f("AdminPlataforma")])).toEqual([]);
    expect(perfisDe(null)).toEqual([]);
  });
  it("podeFazer respeita função e escopo", () => {
    const fs = [f("Professor", "Turma", 7)];
    expect(podeFazer(fs, "Professor")).toBe(true);
    expect(podeFazer(fs, "Professor", { tipo: "Turma", id: 7 })).toBe(true);
    expect(podeFazer(fs, "Professor", { tipo: "Turma", id: 8 })).toBe(false);
    expect(podeFazer(fs, "Diretor")).toBe(false);
    expect(podeFazer([f("Diretor")], "Diretor", { tipo: "Turma", id: 9 })).toBe(true); // escopo Escola cobre tudo
  });
});
