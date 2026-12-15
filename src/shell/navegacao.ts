import type { Perfil } from "@/auth/permissoes";
import type { NomeIcone } from "@/ui/Icone";

/** `secao` = último segmento da URL (`/{perfil}/{secao}`); `modulo` liga o item a uma capacidade da escola. */
export interface ItemNav { secao: string; rotulo: string; modulo?: string; icone: NomeIcone }

export const ROTULO_PERFIL: Record<Perfil, string> = {
  professor: "Professor", secretaria: "Secretaria", coordenacao: "Coordenação", direcao: "Direção",
};
export const INICIO: Record<Perfil, string> = { professor: "Hoje", secretaria: "Painel", coordenacao: "Painel", direcao: "Painel" };

export const NAV: Record<Exclude<Perfil, "professor">, ItemNav[]> = {
  secretaria: [
    { secao: "alunos", rotulo: "Alunos", icone: "school" },
    { secao: "matriculas", rotulo: "Matrículas", icone: "assignment-ind" },
    { secao: "turmas", rotulo: "Turmas", icone: "groups" },
    { secao: "mapao", rotulo: "Lançamento de notas", icone: "grid-on" },
    { secao: "calendario", rotulo: "Calendário", icone: "calendar-month" },
    { secao: "documentos", rotulo: "Documentos", icone: "description" },
    { secao: "pagamentos", rotulo: "Pagamentos", modulo: "financeiro", icone: "payments" },
    { secao: "importacao", rotulo: "Importação", icone: "upload-file" },
  ],
  coordenacao: [
    { secao: "turmas", rotulo: "Turmas", icone: "groups" },
    { secao: "mapao", rotulo: "Lançamento de notas", icone: "grid-on" },
  ],
  direcao: [
    { secao: "mapao", rotulo: "Lançamento de notas e fechamento", icone: "grid-on" },
    { secao: "documentos", rotulo: "Documentos", icone: "description" },
    { secao: "usuarios", rotulo: "Usuários", icone: "manage-accounts" },
    { secao: "configuracoes", rotulo: "Configurações", icone: "settings" },
    { secao: "importacao", rotulo: "Importação e dados", icone: "upload-file" },
    { secao: "minha-assinatura", rotulo: "Minha assinatura", icone: "workspace-premium" },
    { secao: "auditoria", rotulo: "Auditoria", icone: "history" },
  ],
};
export const ICONE_INICIO: Record<Perfil, NomeIcone> = { professor: "today", secretaria: "dashboard", coordenacao: "dashboard", direcao: "insights" };
export const caminho = (p: Perfil, secao = "") => `/${p}${secao ? `/${secao}` : ""}`;
