// Alunos, matrículas, turmas e calendário (Fase 4). Tipos vêm do schema gerado.
import type { components } from "./schema";
import { requisitar, requisitarTexto } from "./client";

type S = components["schemas"];
export type Aluno = S["AlunoResponse"];
export type AlunoResumo = S["AlunoResumoResponse"];
export type AlunoRequest = S["AlunoRequest"];
export type SituacaoAluno = S["SituacaoAluno"];
export type Responsavel = S["ResponsavelRequest"];
export type Matricula = S["MatriculaResponse"];
export type Turma = S["TurmaResponse"];
export type Enturmado = S["EnturmadoResponse"];
export type Serie = S["SerieResponse"];
export type Item = S["ItemResponse"];
export type AnoLetivo = S["AnoLetivoResponse"];
export type Esquema = S["EsquemaResponse"];
export type Periodo = S["PeriodoResponse"];
export type PeriodoRequest = S["PeriodoRequest"];
export type RegraMedia = S["RegraMedia"];
export type RegraRecuperacao = S["RegraRecuperacao"];
export type CriarEsquema = S["CriarEsquemaRequest"];
export type Pagina<T> = { items?: T[] | null; page?: number; pageSize?: number; total?: number };
type Sinal = AbortSignal | undefined;
const v1 = "/api/v1";

// Alunos
export const listarAlunos = (c: { q?: string; situacao?: string; page: number; pageSize?: number }, sinal?: Sinal) =>
  requisitar<Pagina<AlunoResumo>>("GET", `${v1}/alunos`, { consulta: { ...c, pageSize: c.pageSize ?? 25 }, sinal });
export const obterAluno = (id: number, sinal?: Sinal) => requisitar<Aluno>("GET", `${v1}/alunos/${id}`, { sinal });
export const criarAluno = (corpo: AlunoRequest) => requisitar<Aluno>("POST", `${v1}/alunos`, { corpo });
export const atualizarAluno = (id: number, corpo: AlunoRequest) => requisitar<Aluno>("PUT", `${v1}/alunos/${id}`, { corpo });
export const exportarAlunos = () => requisitarTexto("GET", `${v1}/alunos/exportar`);
export const exportarTurmas = (anoLetivoId: number) => requisitarTexto("GET", `${v1}/turmas/exportar`, { consulta: { anoLetivoId } });

// Estrutura
export const listarAnos = (sinal?: Sinal) => requisitar<Pagina<AnoLetivo>>("GET", `${v1}/anos-letivos`, { consulta: { pageSize: 100 }, sinal });
export const criarAno = (ano: number) => requisitar<AnoLetivo>("POST", `${v1}/anos-letivos`, { corpo: { ano } });
export const listarSeries = (q: string, page: number, sinal?: Sinal) => requisitar<Pagina<Serie>>("GET", `${v1}/series`, { consulta: { q, page, pageSize: 20, arquivado: false }, sinal });
export const listarSegmentos = (q: string, page: number, sinal?: Sinal) => requisitar<Pagina<Item>>("GET", `${v1}/segmentos`, { consulta: { q, page, pageSize: 20, arquivado: false }, sinal });

// Turmas
export const listarTurmas = (c: { anoLetivoId?: number; arquivada?: boolean; q?: string; page: number; pageSize?: number }, sinal?: Sinal) =>
  requisitar<Pagina<Turma>>("GET", `${v1}/turmas`, { consulta: { pageSize: 25, ...c }, sinal });
export const obterTurma = (id: number, sinal?: Sinal) => requisitar<Turma>("GET", `${v1}/turmas/${id}`, { sinal });
export const criarTurma = (corpo: S["CriarTurmaRequest"]) => requisitar<Turma>("POST", `${v1}/turmas`, { corpo });
export const atualizarTurma = (id: number, corpo: S["AtualizarTurmaRequest"]) => requisitar<Turma>("PUT", `${v1}/turmas/${id}`, { corpo });
export const criarTurmasEmLote = (corpo: S["CriarTurmasEmLoteRequest"]) => requisitar<Turma[]>("POST", `${v1}/turmas/lote`, { corpo });
export const copiarTurmas = (anoOrigemId: number, anoDestinoId: number) => requisitar<S["CopiaResponse"]>("POST", `${v1}/turmas/copiar`, { corpo: { anoOrigemId, anoDestinoId } });
export const arquivarTurma = (id: number) => requisitar<Turma>("POST", `${v1}/turmas/${id}/arquivar`);
export const reativarTurma = (id: number) => requisitar<Turma>("POST", `${v1}/turmas/${id}/reativar`);
export const listarEnturmados = (id: number, page: number, q: string, sinal?: Sinal) =>
  requisitar<Pagina<Enturmado>>("GET", `${v1}/turmas/${id}/alunos`, { consulta: { page, q, pageSize: 50 }, sinal });

// Matrículas
export const listarMatriculasDoAluno = (alunoId: number, sinal?: Sinal) => requisitar<Pagina<Matricula>>("GET", `${v1}/matriculas`, { consulta: { alunoId, pageSize: 50 }, sinal });
export const matricular = (corpo: S["MatricularRequest"]) => requisitar<Matricula>("POST", `${v1}/matriculas`, { corpo });
export const remanejar = (id: number, corpo: S["RemanejarRequest"]) => requisitar<Matricula>("POST", `${v1}/matriculas/${id}/remanejar`, { corpo });
export const cancelarMatricula = (id: number, motivo: string) => requisitar<Matricula>("POST", `${v1}/matriculas/${id}/cancelar`, { corpo: { motivo } });

// Calendário (esquemas de períodos)
export const listarEsquemas = (anoLetivoId: number, sinal?: Sinal) => requisitar<Pagina<Esquema>>("GET", `${v1}/esquemas-periodos`, { consulta: { anoLetivoId, pageSize: 100 }, sinal });
export const criarEsquema = (corpo: CriarEsquema) => requisitar<Esquema>("POST", `${v1}/esquemas-periodos`, { corpo });
export const atualizarRegra = (id: number, corpo: S["RegraRequest"]) => requisitar<Esquema>("PUT", `${v1}/esquemas-periodos/${id}`, { corpo });
export const adicionarPeriodo = (id: number, corpo: PeriodoRequest) => requisitar<Esquema>("POST", `${v1}/esquemas-periodos/${id}/periodos`, { corpo });
export const atualizarPeriodo = (id: number, periodoId: number, corpo: PeriodoRequest) => requisitar<Esquema>("PUT", `${v1}/esquemas-periodos/${id}/periodos/${periodoId}`, { corpo });
export const obterEsquema = (id: number, sinal?: Sinal) => requisitar<Esquema>("GET", `${v1}/esquemas-periodos/${id}`, { sinal });
