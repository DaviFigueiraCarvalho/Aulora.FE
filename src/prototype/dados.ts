// PROTÓTIPO DESCARTÁVEL: dados fixos e determinísticos (sem Math.random). Removido na Fase 6.
import type { Nota } from "./calculo";

export const ALUNOS = [
  "Alice Martins", "Arthur Nogueira", "Beatriz Souza", "Benício Lima", "Bruna Carvalho",
  "Caio Ribeiro", "Camila Duarte", "Daniel Freitas", "Davi Lucca Rocha", "Eduarda Pinto",
  "Enzo Gabriel Alves", "Fernanda Teixeira", "Gabriel Moreira", "Giovanna Batista", "Heitor Campos",
  "Helena Barros", "Igor Monteiro", "Isabela Cardoso", "João Pedro Araújo", "Júlia Ferreira",
  "Kauã Andrade", "Larissa Gomes", "Lorenzo Cunha", "Luana Medeiros", "Lucas Azevedo",
  "Manuela Siqueira", "Matheus Correia", "Mariana Xavier", "Miguel Ramos", "Nicole Vieira",
  "Otávio Brandão", "Pedro Henrique Dias", "Rafaela Mendes", "Rodrigo Fonseca", "Sofia Castro",
  "Tiago Pacheco", "Valentina Borges", "Vinícius Neves", "Yasmin Lopes", "Yuri Salgado",
] as const;

// Definidas pela ESCOLA para o período (o professor só lança notas). No real virão da API.
export const AVALIACOES = ["Av1", "Trabalho", "Simulado", "Av2"] as const;

export const TURMAS = ["7º A", "7º B"] as const;
export const DISCIPLINAS = ["Matemática", "Português", "Ciências"] as const;
export const PERIODOS = ["1º bim.", "2º bim.", "3º bim.", "4º bim."] as const;
export const AULAS_NO_PERIODO = 40;

export interface Selecao { turma: number; disciplina: number; periodo: number }
export interface Linha { notas: Nota[]; mediaDireta: Nota; faltas: number }

export function gerador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mesma seleção → mesmos dados. Alguns alunos vão mal de propósito para exercitar os destaques. */
export function gerarLinhas(s: Selecao): Linha[] {
  const rnd = gerador((s.turma + 1) * 1009 + (s.disciplina + 1) * 131 + (s.periodo + 1) * 17);
  const lancadas = 2 + s.periodo; // quanto mais avançado o período, mais colunas lançadas
  return ALUNOS.map((_, i) => {
    const nivel = rnd();
    const base = nivel < 0.18 ? 3.5 + rnd() * 2 : 5.8 + rnd() * 4;
    const notas: Nota[] = AVALIACOES.map((_, c) =>
      c < lancadas ? Math.min(10, Math.max(0, Math.round((base + (rnd() - 0.5) * 2.4) * 10) / 10)) : null,
    );
    const faltas = rnd() < 0.15 ? 11 + Math.floor(rnd() * 5) : Math.floor(rnd() * 7);
    // Alguns alunos têm só a média lançada direto, sem atividades.
    if (i % 9 === 4) {
      return { notas: notas.map(() => null), mediaDireta: Math.round(Math.min(10, base) * 10) / 10, faltas };
    }
    return { notas, mediaDireta: null, faltas };
  });
}
