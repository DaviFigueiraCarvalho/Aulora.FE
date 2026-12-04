// Regras de UX da fase 8. O servidor decide; aqui só se evita viagem inútil e se explica o resultado.
import { contraste, hexValido } from "@/theme/contraste";
import type { Assinatura, Configuracao, EmitirDocumento, FuncaoEscopo, ResultadoImportacao, TipoDocumento, Usuario } from "@/api/gestao";

// ---- documentos ----
export type CampoDoc = "aluno" | "ano" | "turma" | "periodo" | "disciplina";
export interface DefDoc { tipo: TipoDocumento; rotulo: string; ajuda: string; campos: readonly CampoDoc[] }
/** Quais escolhas cada documento pede (espelha a exigência do servidor; ele valida de novo). */
export const DOCUMENTOS: readonly DefDoc[] = [
  { tipo: "Boletim", rotulo: "Boletim", ajuda: "Notas e frequência do aluno no ano.", campos: ["aluno", "ano"] },
  { tipo: "Diario", rotulo: "Diário de classe", ajuda: "Conteúdo e presença de uma disciplina em um período.", campos: ["turma", "disciplina", "periodo"] },
  { tipo: "AtaResultadosFinais", rotulo: "Ata de resultados finais", ajuda: "Resultado final de cada aluno da turma.", campos: ["turma"] },
  { tipo: "DeclaracaoMatricula", rotulo: "Declaração de matrícula", ajuda: "Para aluno ativo, com matrícula vigente.", campos: ["aluno", "ano"] },
  { tipo: "DeclaracaoTransferencia", rotulo: "Declaração de transferência", ajuda: "Só para aluno com situação Transferido.", campos: ["aluno"] },
  { tipo: "Historico", rotulo: "Histórico escolar", ajuda: "Todos os anos cursados pelo aluno.", campos: ["aluno"] },
  { tipo: "AtaMatriculados", rotulo: "Ata de matriculados", ajuda: "Lista de alunos matriculados na turma.", campos: ["turma"] },
];
export const defDoc = (t: TipoDocumento) => DOCUMENTOS.find((d) => d.tipo === t)!;
export const rotuloDoc = (t?: TipoDocumento) => (t ? defDoc(t).rotulo : "Documento");

const ROTULO_CAMPO: Record<CampoDoc, string> = { aluno: "o aluno", ano: "o ano letivo", turma: "a turma", periodo: "o período", disciplina: "a disciplina" };
export type EscolhaDoc = Partial<Record<CampoDoc, number | null>>;
/** Monta o pedido de emissão só com o que o tipo usa; devolve o que falta escolher. */
export function montarEmissao(tipo: TipoDocumento, e: EscolhaDoc): { corpo: EmitirDocumento; faltando: string[] } {
  const campos = defDoc(tipo).campos;
  const faltando = campos.filter((c) => !e[c]).map((c) => `Escolha ${ROTULO_CAMPO[c]}.`);
  return {
    corpo: {
      tipo,
      alunoId: campos.includes("aluno") ? e.aluno ?? null : null,
      anoLetivoId: campos.includes("ano") ? e.ano ?? null : null,
      turmaId: campos.includes("turma") ? e.turma ?? null : null,
      periodoId: campos.includes("periodo") ? e.periodo ?? null : null,
      disciplinaId: campos.includes("disciplina") ? e.disciplina ?? null : null,
    },
    faltando,
  };
}
export const nomeArquivoDoc = (titulo: string | null | undefined, id: number) =>
  `${(titulo ?? "documento").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "").toLowerCase().slice(0, 60) || "documento"}-${id}.pdf`;

// ---- usuários ----
export type FuncaoNome = "Professor" | "Secretaria" | "Coordenador" | "Diretor" | "TI";
const CAMADA: Record<string, number> = { Professor: 1, Secretaria: 1, Coordenador: 2, Diretor: 3, TI: 3, AdminPlataforma: 4 };
export const camadaDe = (funcoes: readonly { funcao?: string }[] | null | undefined) => Math.max(0, ...(funcoes ?? []).map((f) => CAMADA[f.funcao ?? ""] ?? 0));
/** Funções que o ator pode atribuir: só camadas abaixo da sua (a mesma regra do servidor, só para ocultar o resto). */
export const funcoesCriaveis = (ator: readonly { funcao?: string }[] | null | undefined): FuncaoNome[] =>
  (["Professor", "Secretaria", "Coordenador"] as const).filter((f) => CAMADA[f]! < camadaDe(ator));
export const podeGerirUsuario = (ator: readonly { funcao?: string }[] | null | undefined, alvo: Pick<Usuario, "funcoes">) => camadaDe(ator) > camadaDe(alvo.funcoes);
export const ROTULO_FUNCAO: Record<string, string> = { Professor: "Professor", Secretaria: "Secretaria", Coordenador: "Coordenação", Diretor: "Direção", TI: "TI" };
export type EscopoProfessor = "Turma" | "Serie" | "Disciplina";
/** Escopo que cada função exige no servidor. Professor escolhe entre três; as outras têm um só. */
export const escopoDaFuncao = (f: FuncaoNome, prof: EscopoProfessor): FuncaoEscopo["escopo"] => (f === "Professor" ? prof : f === "Coordenador" ? "Segmento" : "Escola");
export function validarUsuario(v: { nome: string; username?: string; senha?: string; senhaMinima: number; email: string; escopoId: number | null; funcao: FuncaoNome }, novo: boolean): Record<string, string> {
  const e: Record<string, string> = {};
  if (!v.nome.trim()) e.nome = "Informe o nome.";
  if (novo && !v.username?.trim()) e.username = "Informe o usuário de acesso.";
  if (novo && (v.senha ?? "").length < v.senhaMinima) e.password = `A senha provisória precisa de pelo menos ${v.senhaMinima} caracteres.`;
  if (v.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "E-mail inválido.";
  if (v.funcao !== "Secretaria" && !v.escopoId) e.escopoId = v.funcao === "Coordenador" ? "Escolha o segmento." : "Escolha a turma, série ou disciplina.";
  return e;
}
export const motivoValido = (m: string) => m.trim().length >= 3;

// ---- assinatura ----
export interface AvisoAssinatura { tom: "aviso" | "erro" | "ok"; titulo: string; texto: string }
export const reais = (centavos?: number | null) => ((centavos ?? 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const dataBr = (iso?: string | null) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
/** Texto de situação vindo só do que o servidor informou (nada de prazo calculado aqui). */
export function avisoDaAssinatura(a: Pick<Assinatura, "situacao" | "somenteLeitura" | "somenteLeituraAPartirDe" | "motivoSuspensao">, carenciaDias?: number): AvisoAssinatura {
  if (a.somenteLeitura) return { tom: "erro", titulo: "Escola em modo somente leitura", texto: "Você pode consultar e baixar documentos, mas não lançar nem alterar nada até regularizar o pagamento." };
  if (a.situacao === "Suspensa") return { tom: "erro", titulo: "Assinatura suspensa", texto: a.motivoSuspensao ? `Motivo: ${a.motivoSuspensao}` : "Procure o suporte do Aulora." };
  if (a.situacao === "Cancelada") return { tom: "erro", titulo: "Assinatura cancelada", texto: "Procure o suporte do Aulora para reativar." };
  if (a.situacao === "EmAtraso") {
    const quando = a.somenteLeituraAPartirDe ? ` A partir de ${dataBr(a.somenteLeituraAPartirDe)} a escola passa a somente leitura.` : carenciaDias ? ` Após ${carenciaDias} dias de carência a escola passa a somente leitura.` : "";
    return { tom: "aviso", titulo: "Pagamento em atraso", texto: `Pague a fatura em aberto para evitar o bloqueio.${quando}` };
  }
  return { tom: "ok", titulo: "Assinatura em dia", texto: "Nenhuma pendência." };
}
export const ROTULO_SITUACAO_ASSINATURA: Record<string, string> = { Ativa: "Ativa", EmAtraso: "Em atraso", Suspensa: "Suspensa", Cancelada: "Cancelada" };

// ---- configurações dirigidas por dados ----
export type TipoCampo = "numero" | "sim_nao" | "cor" | "url" | "texto";
export function tipoDoCampo(c: Pick<Configuracao, "tipo">): TipoCampo {
  switch ((c.tipo ?? "").toLowerCase()) {
    case "inteiro": return "numero";
    case "booleano": return "sim_nao";
    case "cor": return "cor";
    case "url": return "url";
    default: return "texto"; // tipo novo no servidor aparece como texto até o app aprender a desenhá-lo
  }
}
export const paraTexto = (v: unknown) => (v == null ? "" : String(v));
export function converterValor(tipo: TipoCampo, texto: string): unknown { return tipo === "numero" ? Number(texto) : texto; }
/** Validação só de UX; o servidor repete e vence. Devolve a mensagem ou null. */
export function validarCampo(c: Pick<Configuracao, "tipo" | "min" | "max">, texto: string): string | null {
  switch (tipoDoCampo(c)) {
    case "numero": {
      if (!/^\d+$/.test(texto.trim())) return "Informe um número inteiro.";
      const n = Number(texto);
      if (c.min != null && n < c.min || c.max != null && c.max > 0 && n > c.max) return `Informe um valor entre ${c.min ?? 0} e ${c.max}.`;
      return null;
    }
    case "cor": return /^#[0-9a-fA-F]{6}$/.test(texto.trim()) ? null : "Use o formato #RRGGBB.";
    case "url": return texto === "" || /^https:\/\/\S+$/.test(texto) && texto.length <= 500 ? null : "Use um endereço https ou deixe vazio.";
    default: return texto.length <= 500 ? null : "Até 500 caracteres.";
  }
}
export const ORIGEM: Record<string, string> = { escola: "definido pela escola", plataforma: "definido pela plataforma", ambiente: "padrão do ambiente", padrao: "padrão do sistema" };
/** Alterados = diferentes do valor efetivo carregado. */
export function itensAlterados(lista: readonly Configuracao[], rascunho: Readonly<Record<string, string>>) {
  return lista.filter((c) => c.chave && c.editavel && c.chave in rascunho && rascunho[c.chave] !== paraTexto(c.valor))
    .map((c) => ({ chave: c.chave!, valor: converterValor(tipoDoCampo(c), rascunho[c.chave!]!) }));
}
export const agruparConfig = (lista: readonly Configuracao[]) => {
  const grupos = new Map<string, Configuracao[]>();
  for (const c of lista) { const g = (c.chave ?? "").split(".")[0] ?? ""; grupos.set(g, [...(grupos.get(g) ?? []), c]); }
  return [...grupos].map(([chave, itens]) => ({ chave, titulo: TITULO_GRUPO[chave] ?? chave, itens }));
};
const TITULO_GRUPO: Record<string, string> = { tema: "Aparência", sessao: "Sessão", senha: "Senha", offline: "Uso sem internet", cobranca: "Cobrança", notas: "Notas e frequência", modulo: "Módulos" };

// ---- importação ----
export const ROTULO_IMPORTACAO: Record<string, { rotulo: string; colunas: string }> = {
  Alunos: { rotulo: "Alunos", colunas: "nome, data_nascimento" },
  Responsaveis: { rotulo: "Responsáveis", colunas: "aluno_nome, aluno_nascimento, nome, tipo" },
  Turmas: { rotulo: "Turmas", colunas: "ano, segmento, serie, rotulo, vagas" },
  Notas: { rotulo: "Notas", colunas: "avaliacao_id, matricula_id, valor" },
};
export interface ResumoImportacao { tom: "ok" | "aviso" | "erro"; titulo: string; detalhe: string; podeConfirmar: boolean }
/** Erro parcial: o servidor grava as linhas válidas e lista as inválidas; a tela deixa isso explícito. */
export function resumirImportacao(r: ResultadoImportacao): ResumoImportacao {
  const erros = r.erros?.length ?? 0;
  const validas = (r.criados ?? 0) + (r.atualizados ?? 0);
  const partes = `${r.criados ?? 0} novos, ${r.atualizados ?? 0} atualizados, ${r.ignorados ?? 0} ignorados, ${erros} com erro`;
  if (r.simulado) {
    if (erros === 0) return { tom: "ok", titulo: "Simulação sem erros", detalhe: `${partes}. Nada foi gravado ainda.`, podeConfirmar: validas > 0 };
    return { tom: "aviso", titulo: `${erros} ${erros === 1 ? "linha com erro" : "linhas com erro"}`, detalhe: `${partes}. Se você confirmar, só as linhas corretas serão gravadas; as com erro ficam de fora.`, podeConfirmar: validas > 0 };
  }
  return erros === 0
    ? { tom: "ok", titulo: "Importação concluída", detalhe: partes + ".", podeConfirmar: false }
    : { tom: "aviso", titulo: "Importação concluída com linhas de fora", detalhe: `${partes}. Corrija as linhas listadas e importe só elas.`, podeConfirmar: false };
}
export const rotuloErroLinha = (linha?: number) => (linha ? `Linha ${linha}` : "Arquivo");

// ---- pagamentos ----
export const ROTULO_PAGAMENTO: Record<string, string> = { EmAberto: "Em aberto", Atrasado: "Atrasado", Pago: "Pago" };
export const hojeIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export function centavosDe(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/, "").replace(/\./g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(t)) return null;
  const c = Math.round(Number(t) * 100);
  return c > 0 ? c : null;
}

// ---- prévia de tema ----
export const CONTRASTE_MINIMO_PAR = 4.5;
/** Contraste entre principal e destaque (o servidor exige 4,5:1); `null` enquanto algum hex for inválido. */
export function avaliarPar(principal: string, destaque: string): { razao: number; ok: boolean } | null {
  if (!hexValido(principal.trim()) || !hexValido(destaque.trim())) return null;
  const razao = contraste(principal.trim(), destaque.trim());
  return { razao, ok: razao >= CONTRASTE_MINIMO_PAR };
}
