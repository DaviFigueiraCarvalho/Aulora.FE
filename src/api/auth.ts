import type { components } from "./schema";
import { requisitar } from "./client";

export type LoginRequest = components["schemas"]["LoginRequest"];
export type LoginResponse = components["schemas"]["LoginResponse"];
export type UsuarioAtual = components["schemas"]["CurrentUserResponse"];
export type FuncaoEscopo = components["schemas"]["FuncaoEscopoDto"];
export type Funcao = components["schemas"]["Funcao"];

const base = "/api/v1/auth";
export const login = (corpo: LoginRequest, web: boolean) => requisitar<LoginResponse>("POST", `${base}/login`, { corpo, auth: false, cookie: web });
/** Web: sem corpo útil, o cookie HttpOnly leva o refresh. App: refresh token no corpo. */
export const refresh = (refreshToken: string | null, web: boolean) =>
  requisitar<LoginResponse>("POST", `${base}/refresh`, { corpo: web ? {} : { refreshToken }, auth: false, cookie: web });
export const logout = (refreshToken: string | null, web: boolean) =>
  requisitar<void>("POST", `${base}/logout`, { corpo: web ? {} : { refreshToken }, auth: false, cookie: web });
export const logoutAll = () => requisitar<void>("POST", `${base}/logout-all`);
export const usuarioAtual = (sinal?: AbortSignal) => requisitar<UsuarioAtual>("GET", `${base}/me`, { sinal });
