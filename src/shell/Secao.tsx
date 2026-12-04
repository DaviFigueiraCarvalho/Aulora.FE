import { useLocalSearchParams } from "expo-router";
import type { Perfil } from "@/auth/permissoes";
import { useCapacidade } from "@/config/ConfigProvider";
import { Alunos } from "@/secretaria/Alunos";
import { Calendario } from "@/secretaria/Calendario";
import { Mapao } from "@/mapao/Mapao";
import { Matriculas } from "@/secretaria/Matriculas";
import { Turmas } from "@/secretaria/Turmas";
import { NAV } from "./navegacao";
import { Usuarios } from "./Usuarios";
import { EmConstrucao, Indisponivel } from "./Vazias";

/** Rota `[secao]` de um perfil: só existe se está na navegação e o módulo está ligado (URL direta cai em "indisponível"). */
export function Secao({ perfil }: { perfil: Exclude<Perfil, "professor"> }) {
  const { secao } = useLocalSearchParams<{ secao: string }>();
  const item = NAV[perfil].find((i) => i.secao === secao);
  const ligado = useCapacidade(item?.modulo);
  if (item && ligado && item.secao === "mapao") return <Mapao perfil={perfil} />;
  if (item && ligado && perfil === "direcao" && item.secao === "usuarios") return <Usuarios />;
  if (item && ligado && perfil === "secretaria") { const T = { alunos: Alunos, matriculas: Matriculas, turmas: Turmas, calendario: Calendario }[item.secao as string]; if (T) return <T />; }
  if (item && ligado && perfil === "coordenacao" && item.secao === "turmas") return <Turmas />;
  return item && ligado ? <EmConstrucao titulo={item.rotulo} /> : <Indisponivel />;
}
