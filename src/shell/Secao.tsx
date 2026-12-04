import { useLocalSearchParams } from "expo-router";
import type { Perfil } from "@/auth/permissoes";
import { useCapacidade } from "@/config/ConfigProvider";
import { NAV } from "./navegacao";
import { Usuarios } from "./Usuarios";
import { EmConstrucao, Indisponivel } from "./Vazias";

/** Rota `[secao]` de um perfil: só existe se está na navegação e o módulo está ligado (URL direta cai em "indisponível"). */
export function Secao({ perfil }: { perfil: Exclude<Perfil, "professor"> }) {
  const { secao } = useLocalSearchParams<{ secao: string }>();
  const item = NAV[perfil].find((i) => i.secao === secao);
  const ligado = useCapacidade(item?.modulo);
  if (item && ligado && perfil === "direcao" && item.secao === "usuarios") return <Usuarios />;
  return item && ligado ? <EmConstrucao titulo={item.rotulo} /> : <Indisponivel />;
}
