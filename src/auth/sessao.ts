// Instância única do gestor, ligada ao cliente HTTP, mais o hook de leitura.
import { useSyncExternalStore } from "react";
import { ligarSessao } from "@/api/client";
import * as api from "@/api/auth";
import { criarGestor } from "./gestor";
import * as plataforma from "./plataforma";
import { limparCache } from "@/mapao/cache";
import { apagarCacheLocal } from "@/seguranca/cofre";
import { banco } from "@/offline/banco";
import { parar, temPendentes } from "@/offline/motor";

export const gestor = criarGestor({
  web: plataforma.CLIENTE_WEB,
  lerRefresh: plataforma.lerRefresh,
  gravarRefresh: plataforma.gravarRefresh,
  login: api.login, refresh: api.refresh, logout: api.logout, logoutAll: api.logoutAll,
  usuarioAtual: () => api.usuarioAtual(),
  // Sair de propósito apaga tudo. Sessão que expirou NÃO apaga lançamentos ainda não enviados (ficam cifrados até a pessoa entrar de novo).
  limparLocal: async (voluntario) => {
    limparCache();
    const guardar = !voluntario && (await temPendentes().catch(() => true));
    parar();
    if (guardar) await banco.limparLeitura().catch(() => {}); else await apagarCacheLocal();
  },
});
ligarSessao({ token: gestor.token, renovar: gestor.renovar, encerrada: gestor.encerrada });

export const useSessao = () => useSyncExternalStore(gestor.assinar, gestor.estado, gestor.estado);
/** Usuário atual; só dentro de rotas autenticadas. */
export function useUsuario() {
  const e = useSessao();
  if (e.tipo !== "autenticada") throw new Error("useUsuario fora de sessão autenticada");
  return e.usuario;
}
