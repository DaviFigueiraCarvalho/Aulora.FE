import type { ReactNode } from "react";
import { Redirect } from "expo-router";
import { perfisDe, type Perfil } from "./permissoes";
import { useUsuario } from "./sessao";

/** Só renderiza se o usuário tem o perfil; senão volta ao início do que ele pode ver. Conveniência: o servidor decide. */
export function RotaProtegida({ perfil, children }: { perfil: Perfil; children: ReactNode }) {
  const u = useUsuario();
  return perfisDe(u.funcoes).includes(perfil) ? <>{children}</> : <Redirect href="/" />;
}
