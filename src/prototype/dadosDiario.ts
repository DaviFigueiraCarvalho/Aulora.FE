// PROTÓTIPO DESCARTÁVEL: aulas, conteúdo e presença fixos e determinísticos. No real vêm da API (diário).
import { ALUNOS, gerador, type Selecao } from "./dados";

export type Presenca = "P" | "F" | "J"; // presente, falta, falta justificada
export interface Aula { data: Date; conteudo: string; presencas: Presenca[] }

const CONTEUDOS = [
  ["Frações equivalentes", "Operações com frações", "Números decimais", "Porcentagem", "Razão e proporção", "Regra de três", "Equações do 1º grau", "Revisão para a Av1"],
  ["Interpretação de texto", "Classes de palavras", "Sujeito e predicado", "Crônica: leitura", "Concordância verbal", "Produção de texto", "Pontuação", "Revisão para a Av1"],
  ["Células e tecidos", "Sistema digestório", "Sistema respiratório", "Circulação", "Ecossistemas", "Cadeia alimentar", "Experimento: fotossíntese", "Revisão para a Av1"],
] as const;

export function gerarAulas(s: Selecao, quantas = 20): Aula[] {
  const rnd = gerador((s.turma + 1) * 733 + (s.disciplina + 1) * 97 + (s.periodo + 1) * 13);
  const pool = CONTEUDOS[s.disciplina % CONTEUDOS.length]!;
  const dia = new Date(2026, 1 + s.periodo * 2, 2); // início de cada bimestre (aprox.)
  const faltosos = ALUNOS.map(() => (rnd() < 0.2 ? 0.35 : 0.05)); // alguns faltam bem mais
  const aulas: Aula[] = [];
  while (aulas.length < quantas) {
    if (dia.getDay() !== 0 && dia.getDay() !== 6) {
      const i = aulas.length;
      aulas.push({
        data: new Date(dia),
        conteudo: pool[i % pool.length]!,
        presencas: faltosos.map((p) => (rnd() < p ? (rnd() < 0.25 ? "J" : "F") : "P")),
      });
    }
    dia.setDate(dia.getDate() + 1);
  }
  return aulas;
}

export const formatarData = (d: Date) =>
  d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
export const formatarDiaSemana = (d: Date) =>
  d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

export const faltasDe = (aulas: readonly Aula[], aluno: number) =>
  aulas.filter((a) => a.presencas[aluno] !== "P").length;

/** Próximo dia útil após a última aula; todos os alunos já nascem presentes. */
export function novaAula(aulas: readonly Aula[], alunos: number): Aula {
  const data = new Date(aulas.length ? aulas[aulas.length - 1]!.data : Date.now());
  do data.setDate(data.getDate() + 1); while (data.getDay() === 0 || data.getDay() === 6);
  return { data, conteudo: "", presencas: Array<Presenca>(alunos).fill("P") };
}
