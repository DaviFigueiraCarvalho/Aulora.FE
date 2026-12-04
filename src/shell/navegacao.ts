import type { Perfil } from "@/auth/permissoes";

/** `secao` = último segmento da URL (`/{perfil}/{secao}`); `modulo` liga o item a uma capacidade da escola. */
export interface ItemNav { secao: string; rotulo: string; modulo?: string }

export const ROTULO_PERFIL: Record<Perfil, string> = {
  professor: "Professor", secretaria: "Secretaria", coordenacao: "Coordenação", direcao: "Direção",
};
export const INICIO: Record<Perfil, string> = { professor: "Hoje", secretaria: "Painel", coordenacao: "Painel", direcao: "Resultados" };

export const NAV: Record<Exclude<Perfil, "professor">, ItemNav[]> = {
  secretaria: [
    { secao: "alunos", rotulo: "Alunos" },
    { secao: "matriculas", rotulo: "Matrículas" },
    { secao: "turmas", rotulo: "Turmas" },
    { secao: "calendario", rotulo: "Calendário" },
    { secao: "documentos", rotulo: "Documentos" },
    { secao: "pagamentos", rotulo: "Pagamentos", modulo: "financeiro" },
    { secao: "importacao", rotulo: "Importação" },
  ],
  coordenacao: [
    { secao: "turmas", rotulo: "Turmas" },
    { secao: "fechamentos", rotulo: "Fechamentos" },
  ],
  direcao: [
    { secao: "usuarios", rotulo: "Usuários" },
    { secao: "minha-assinatura", rotulo: "Minha assinatura" },
    { secao: "auditoria", rotulo: "Auditoria" },
  ],
};
export const caminho = (p: Perfil, secao = "") => `/${p}${secao ? `/${secao}` : ""}`;
