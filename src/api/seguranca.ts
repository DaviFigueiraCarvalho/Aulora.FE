import type { components } from "./schema";
import { requisitar } from "./client";

export type DoisFatoresInicio = components["schemas"]["DoisFatoresInicio"];
export type DoisFatoresAtivado = components["schemas"]["DoisFatoresAtivado"];
export type RegistroAuditoria = components["schemas"]["RegistroAuditoriaResponse"];
export type Usuario = components["schemas"]["UserResponse"];
export type Paginado<T> = { items?: T[] | null; page?: number; pageSize?: number; total?: number };

const auth = "/api/v1/auth";
/** Resposta sempre 202, exista o e-mail ou não. */
export const recuperarSenha = (email: string, escola: string | null) =>
  requisitar<void>("POST", `${auth}/recuperar-senha`, { corpo: { email, escola }, auth: false });
export const redefinirComToken = (token: string, novaSenha: string) =>
  requisitar<void>("POST", `${auth}/redefinir-senha`, { corpo: { token, novaSenha }, auth: false });
export const alterarSenha = (senhaAtual: string, novaSenha: string) =>
  requisitar<void>("POST", `${auth}/senha`, { corpo: { senhaAtual, novaSenha } });
export const iniciarDoisFatores = (senha: string) => requisitar<DoisFatoresInicio>("POST", `${auth}/2fa/iniciar`, { corpo: { senha } });
export const confirmarDoisFatores = (codigo: string) => requisitar<DoisFatoresAtivado>("POST", `${auth}/2fa/confirmar`, { corpo: { codigo } });
export const desativarDoisFatores = (senha: string, codigo: string) => requisitar<void>("POST", `${auth}/2fa/desativar`, { corpo: { senha, codigo } });

export const listarUsuarios = (q: string, sinal?: AbortSignal) =>
  requisitar<Paginado<Usuario>>("GET", "/api/v1/users", { consulta: { q, pageSize: 50 }, sinal });
export const redefinirSenhaDeUsuario = (id: number, novaSenha: string, motivo: string) =>
  requisitar<void>("POST", `/api/v1/users/${id}/redefinir-senha`, { corpo: { novaSenha, motivo } });
export const auditoriaDeUsuario = (usuarioId: number, sinal?: AbortSignal) =>
  requisitar<Paginado<RegistroAuditoria>>("GET", "/api/v1/auditoria", { consulta: { entidade: "User", q: String(usuarioId), pageSize: 20 }, sinal });
