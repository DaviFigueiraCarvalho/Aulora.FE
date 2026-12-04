import { Redirect } from "expo-router";
import { perfilInicial } from "@/auth/permissoes";
import { gestor, useUsuario } from "@/auth/sessao";
import { caminho } from "@/shell/navegacao";
import { Botao, EstadoVazio, Tela } from "@/ui";

/** Destino inicial por função (a mais alta que o usuário tem). */
export default function Inicio() {
  const u = useUsuario();
  const perfil = perfilInicial(u);
  if (perfil) return <Redirect href={caminho(perfil) as never} />;
  return (
    <Tela>
      <EstadoVazio titulo="Esta conta não usa o aplicativo da escola" descricao="Contas da plataforma entram pelo painel da plataforma." />
      <Botao rotulo="Sair" variante="secundario" onPress={() => void gestor.sair()} />
    </Tela>
  );
}
