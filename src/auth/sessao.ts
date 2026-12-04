// Instância única do gestor, ligada ao cliente HTTP, mais o hook de leitura.
import { useSyncExternalStore } from "react";
import { ligarSessao } from "@/api/client";
import * as api from "@/api/auth";
import { criarGestor } from "./gestor";
import * as plataforma from "./plataforma";
import { limparCache } from "@/mapao/cache";
import { apagarCacheLocal } from "@/seguranca/cofre";

export const gestor = criarGestor({
  web: plataforma.CLIENTE_WEB,
  lerRefresh: plataforma.lerRefresh,
  gravarRefresh: plataforma.gravarRefresh,
  login: api.login, refresh: api.refresh, logout: api.logout, logoutAll: api.logoutAll,
  usuarioAtual: () => api.usuarioAtual(),
  limparLocal: async () => { limparCache(); await apagarCacheLocal(); },
});
ligarSessao({ token: gestor.token, renovar: gestor.renovar, encerrada: gestor.encerrada });

export const useSessao = () => useSyncExternalStore(gestor.assinar, gestor.estado, gestor.estado);
/** Usuário atual; só dentro de rotas autenticadas. */
export function useUsuario() {
  const e = useSessao();
  if (e.tipo !== "autenticada") throw new Error("useUsuario fora de sessão autenticada");
  return e.usuario;
}
