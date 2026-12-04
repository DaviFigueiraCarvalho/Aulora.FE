import { useLocalSearchParams } from "expo-router";
import type { Perfil } from "@/auth/permissoes";
import { useCapacidade } from "@/config/ConfigProvider";
import { Assinatura } from "@/gestao/Assinatura";
import { Auditoria } from "@/gestao/Auditoria";
import { Configuracoes } from "@/gestao/Configuracoes";
import { Documentos } from "@/gestao/Documentos";
import { Importacao } from "@/gestao/Importacao";
import { Pagamentos } from "@/gestao/Pagamentos";
import { Usuarios } from "@/gestao/Usuarios";
import type { TipoDocumento } from "@/api/gestao";
import { DOCUMENTOS } from "@/gestao/regras";
import { Alunos } from "@/secretaria/Alunos";
import { Calendario } from "@/secretaria/Calendario";
import { Mapao } from "@/mapao/Mapao";
import { Matriculas } from "@/secretaria/Matriculas";
import { Turmas } from "@/secretaria/Turmas";
import { NAV } from "./navegacao";
import { EmConstrucao, Indisponivel } from "./Vazias";

/** Rota `[secao]` de um perfil: só existe se está na navegação e o módulo está ligado (URL direta cai em "indisponível"). */
export function Secao({ perfil }: { perfil: Exclude<Perfil, "professor"> }) {
  const { secao, tipo } = useLocalSearchParams<{ secao: string; tipo?: string }>();
  const doc = DOCUMENTOS.find((d) => d.tipo === tipo)?.tipo as TipoDocumento | undefined;
  const item = NAV[perfil].find((i) => i.secao === secao);
  const ligado = useCapacidade(item?.modulo);
  if (item && ligado && item.secao === "mapao") return <Mapao perfil={perfil} />;
  const comuns: Record<string, () => React.JSX.Element> = { documentos: () => <Documentos tipo={doc} />, importacao: () => <Importacao />, pagamentos: () => <Pagamentos /> };
  if (item && ligado && perfil !== "coordenacao" && comuns[item.secao]) return comuns[item.secao]!();
  const direcao: Record<string, () => React.JSX.Element> = { usuarios: () => <Usuarios />, "minha-assinatura": () => <Assinatura />, auditoria: () => <Auditoria />, configuracoes: () => <Configuracoes /> };
  if (item && ligado && perfil === "direcao" && direcao[item.secao]) return direcao[item.secao]!();
  if (item && ligado && perfil === "secretaria") { const T = { alunos: Alunos, matriculas: Matriculas, turmas: Turmas, calendario: Calendario }[item.secao as string]; if (T) return <T />; }
  if (item && ligado && perfil === "coordenacao" && item.secao === "turmas") return <Turmas />;
  return item && ligado ? <EmConstrucao titulo={item.rotulo} /> : <Indisponivel />;
}
