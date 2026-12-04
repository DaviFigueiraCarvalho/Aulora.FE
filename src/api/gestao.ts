// Painel, documentos, usuários, auditoria, assinatura, configurações, importação e pagamentos (Fase 8). Tipos do schema gerado.
import type { components } from "./schema";
import { requisitar, requisitarBytes } from "./client";

type S = components["schemas"];
type Sinal = AbortSignal | undefined;
const v1 = "/api/v1";
export type Pagina<T> = { items?: T[] | null; page?: number; pageSize?: number; total?: number };

export type Painel = S["PainelResponse"];
export type TipoDocumento = S["TipoDocumento"];
export type DocumentoResumo = S["DocumentoResumoResponse"];
export type Documento = S["DocumentoResponse"];
export type EmitirDocumento = S["EmitirDocumentoRequest"];
export type Usuario = S["UserResponse"];
export type FuncaoEscopo = S["FuncaoEscopoDto"];
export type CriarUsuario = S["CreateUserRequest"];
export type AtualizarUsuario = S["UpdateUserRequest"];
export type RegistroAuditoria = S["RegistroAuditoriaResponse"];
export type Assinatura = S["AssinaturaResponse"];
export type Fatura = S["FaturaResponse"];
export type Configuracao = S["ConfiguracaoResponse"];
export type TipoImportacao = S["TipoImportacao"];
export type ResultadoImportacao = S["ImportacaoResponse"];
export type Mensalidade = S["MensalidadeResponse"];
export type SituacaoPagamento = S["SituacaoPagamento"];

export const painel = (anoLetivoId: number | undefined, sinal?: Sinal) =>
  requisitar<Painel>("GET", `${v1}/painel`, { consulta: { anoLetivoId }, sinal });

// Documentos (snapshot imutável: emitir de novo gera outro documento)
export const emitirDocumento = (corpo: EmitirDocumento) => requisitar<Documento>("POST", `${v1}/documentos`, { corpo });
export const obterDocumento = (id: number, sinal?: Sinal) => requisitar<Documento>("GET", `${v1}/documentos/${id}`, { sinal });
export const listarDocumentos = (c: { alunoId?: number; tipo?: TipoDocumento; page: number }, sinal?: Sinal) =>
  requisitar<Pagina<DocumentoResumo>>("GET", `${v1}/documentos`, { consulta: { ...c, pageSize: 15 }, sinal });
export const baixarPdf = (id: number) => requisitarBytes("GET", `${v1}/documentos/${id}/pdf`);

// Usuários (Direção/TI). Não existe excluir: só desativar.
export const listarUsuarios = (c: { q?: string; ativo?: boolean; page: number }, sinal?: Sinal) =>
  requisitar<Pagina<Usuario>>("GET", `${v1}/users`, { consulta: { ...c, pageSize: 20 }, sinal });
export const criarUsuario = (corpo: CriarUsuario) => requisitar<Usuario>("POST", `${v1}/users`, { corpo });
export const atualizarUsuario = (id: number, corpo: AtualizarUsuario) => requisitar<Usuario>("PUT", `${v1}/users/${id}`, { corpo });
export const desativarUsuario = (id: number, motivo: string) => requisitar<Usuario>("POST", `${v1}/users/${id}/desativar`, { corpo: { motivo } });
export const reativarUsuario = (id: number) => requisitar<Usuario>("POST", `${v1}/users/${id}/reativar`);

export const listarAuditoria = (c: { entidade?: string; acao?: string; usuarioId?: number; de?: string; ate?: string; q?: string; page: number }, sinal?: Sinal) =>
  requisitar<Pagina<RegistroAuditoria>>("GET", `${v1}/auditoria`, { consulta: { ...c, pageSize: 25 }, sinal });

// Minha assinatura (só Direção)
export const minhaAssinatura = (sinal?: Sinal) => requisitar<Assinatura>("GET", `${v1}/cobranca/assinatura`, { sinal });
export const minhasFaturas = (page: number, sinal?: Sinal) =>
  requisitar<Pagina<Fatura>>("GET", `${v1}/cobranca/faturas`, { consulta: { page, pageSize: 12 }, sinal });

// Configurações da escola
export const configuracoesDaEscola = (sinal?: Sinal) => requisitar<Configuracao[]>("GET", `${v1}/configuracoes`, { sinal });
export const salvarConfiguracoes = (itens: { chave: string; valor: unknown }[], motivo?: string) =>
  requisitar<Configuracao[]>("PUT", `${v1}/configuracoes`, { corpo: { itens, motivo: motivo || null } });

// Importação CSV (simula por padrão no servidor; aqui o parâmetro é sempre explícito)
export function importarCsv(tipo: TipoImportacao, arquivo: Blob, nome: string, simular: boolean) {
  const form = new FormData();
  form.append("arquivo", arquivo, nome);
  return requisitar<ResultadoImportacao>("POST", `${v1}/importacoes/${tipo}`, { form, consulta: { simular } });
}
export const exportarEscola = () => requisitarBytes("GET", `${v1}/exportacoes/escola`);

// Pagamentos simples
export const listarPagamentos = (c: { situacao?: SituacaoPagamento; q?: string; page: number }, sinal?: Sinal) =>
  requisitar<Pagina<Mensalidade>>("GET", `${v1}/pagamentos`, { consulta: { ...c, pageSize: 20 }, sinal });
export const lancarMensalidade = (corpo: S["LancarMensalidadeRequest"]) => requisitar<Mensalidade>("POST", `${v1}/pagamentos`, { corpo });
export const pagarMensalidade = (id: number, data: string) => requisitar<Mensalidade>("POST", `${v1}/pagamentos/${id}/pagar`, { corpo: { data } });
export const obterUsuario = (id: number, sinal?: Sinal) => requisitar<Usuario>("GET", `${v1}/users/${id}`, { sinal });
