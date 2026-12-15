import { useCallback, useEffect, useMemo, useState } from "react";
import { ScrollView, View, useWindowDimensions } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { consultarMapao, corrigirNotaGestao, exportarMapao, fecharPeriodo, lancarMediaDireta, lancarNota, reabrirPeriodo, type FormatoExportacao, type Mapao as MapaoDados } from "@/api/mapao";
import { desfazerNota, listarAvaliacoes, listarNotas, type Avaliacao, type Nota } from "@/api/professor";
import { listarEsquemas, obterTurma } from "@/api/secretaria";
import { podeFazer, type Perfil } from "@/auth/permissoes";
import { useUsuario } from "@/auth/sessao";
import { formatarNumero } from "@/domain/media";
import { enviarEscrita } from "@/escrita/enviar";
import { useOnline } from "@/offline/useOnline";
import { AvisoSemRede, CASAS, erroDeEscrita, todasAsPaginas } from "@/professor/comum";
import { esquemaDaTurma, isoLocal, periodoAtual } from "@/professor/regras";
import { Escolha, SeletorAno, buscaTurmas, useAnoLetivo, useCarga, useLargo, type Opcao } from "@/secretaria/comum";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Carregando, ConfirmDialog, EstadoErro, EstadoVazio, Superficie, Texto, useToast } from "@/ui";
import { entregarArquivo } from "./arquivo";
import { gravarCache, invalidar, lerCache } from "./cache";
import { DialogoMotivo } from "./DialogoMotivo";
import { GradeMapao } from "./GradeMapao";
import { colunasDaDisciplina, colunasGerais, lerEdicao, linhasDaDisciplina, linhasGerais, modoDoPerfil, NOME_MEDIA_DIRETA, type Col, type Contexto, type Linha } from "./regras";

type MapaoCompleto = MapaoDados & { todos: NonNullable<NonNullable<MapaoDados["alunos"]>["items"]> };
interface Detalhe { avs: Avaliacao[]; notas: Map<number, Map<number, Nota>> }

/** Busca com cache por consulta: mostra o que já foi visto na hora, revalida, e mantém o dado anterior (e a posição de rolagem) enquanto a nova consulta chega. */
function useConsulta<T>(chave: string | null, buscar: (s: AbortSignal) => Promise<T>) {
  const [n, setN] = useState(0);
  const [r, setR] = useState<{ chave: string | null; dados?: T }>({ chave: null });
  const [falha, setFalha] = useState<{ chave: string; msg: string } | null>(null);
  useEffect(() => {
    if (!chave) return;
    const ac = new AbortController();
    buscar(ac.signal).then((d) => { gravarCache(chave, d); setR({ chave, dados: d }); setFalha(null); })
      .catch((e) => { if (!ac.signal.aborted) setFalha({ chave, msg: mensagemDeErro(e) }); });
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, n]);
  const emCache = chave ? lerCache<T>(chave) : undefined;
  const dados = r.chave === chave ? r.dados : (emCache ?? r.dados);
  return { dados, carregando: chave !== null && r.chave !== chave && emCache === undefined, erro: falha?.chave === chave ? falha.msg : null, recarregar: useCallback(() => setN((x) => x + 1), []) };
}

async function buscarMapao(turmaId: number, periodoId: number, s: AbortSignal): Promise<MapaoCompleto> {
  const primeira = await consultarMapao({ turmaId, periodoId, page: 1, pageSize: 100 }, s);
  const todos = [...(primeira.alunos?.items ?? [])];
  const total = primeira.alunos?.total ?? todos.length;
  for (let p = 2; todos.length < total && p <= 30; p++) {
    const itens = (await consultarMapao({ turmaId, periodoId, page: p, pageSize: 100 }, s)).alunos?.items ?? [];
    if (!itens.length) break;
    todos.push(...itens);
  }
  return { ...primeira, todos };
}

async function buscarDetalhe(turmaId: number, disciplinaId: number, periodoId: number, s: AbortSignal): Promise<Detalhe> {
  const avs = (await listarAvaliacoes({ turmaId, disciplinaId, periodoId }, s)).items ?? [];
  const notas = new Map<number, Map<number, Nota>>();
  await Promise.all(avs.map(async (a) => {
    const ns = await todasAsPaginas((p) => listarNotas(a.id!, p, s));
    notas.set(a.id!, new Map(ns.map((x) => [x.matriculaId!, x])));
  }));
  return { avs, notas };
}

type Acao =
  | { tipo: "gestao"; avaliacaoId: number; matriculaId: number; valor: number; versao: number | null; quem: string }
  | { tipo: "desfazer"; avaliacaoId: number; matriculaId: number; quem: string }
  | { tipo: "reabrir" }
  | { tipo: "fechar" };

/** Mapão da turma por período: o servidor consolida e calcula; aqui só se mostra, se coleta e se envia. */
export function Mapao({ perfil, turmaIdInicial }: { perfil: Perfil; turmaIdInicial?: number }) {
  const t = useTema();
  const toast = useToast();
  const online = useOnline();
  const largo = useLargo();
  const alturaJanela = useWindowDimensions().height;
  const funcoes = useUsuario().funcoes;
  const modo = modoDoPerfil(perfil);
  const anos = useAnoLetivo();
  const [turmaId, setTurmaId] = useState<number | null>(turmaIdInicial ?? null);
  const [periodoSel, setPeriodoSel] = useState<number | null>(null);
  const [discSel, setDiscSel] = useState<number | null | undefined>(undefined);
  const [filtros, setFiltros] = useState(true);
  const [acao, setAcao] = useState<Acao | null>(null);
  const [pendentes, setPendentes] = useState<ReadonlySet<string>>(new Set());
  const [arquivo, setArquivo] = useState<FormatoExportacao | null>(null);
  const [fechando, setFechando] = useState(false);
  const [avisoGrade, setAvisoGrade] = useState<string | null>(null);

  const base = useCarga(async (s) => {
    if (!turmaId) return null;
    const turma = await obterTurma(turmaId, s);
    const esquemas = (await listarEsquemas(turma.anoLetivoId!, s)).items ?? [];
    return { turma, esquema: esquemaDaTurma(esquemas, turma) };
  }, [turmaId]);
  const esquema = base.dados?.esquema ?? null;
  const periodos = esquema?.periodos ?? [];
  const periodo = periodos.find((p) => p.id === periodoSel) ?? (esquema ? periodoAtual(esquema, isoLocal(new Date())) : null);
  const periodoId = periodo?.id ?? null;
  const fechado = periodo?.situacao === "Fechado";

  const mapao = useConsulta<MapaoCompleto>(turmaId && periodoId ? `${turmaId}:${periodoId}:mapao` : null, (s) => buscarMapao(turmaId!, periodoId!, s));
  const disciplinas = mapao.dados?.disciplinas ?? [];
  const discId = discSel !== undefined ? discSel : modo === "professor" ? (disciplinas[0]?.id ?? null) : null;
  const detalhe = useConsulta<Detalhe>(turmaId && periodoId && discId ? `${turmaId}:${periodoId}:${discId}:notas` : null, (s) => buscarDetalhe(turmaId!, discId!, periodoId!, s));
  const recarregar = () => { mapao.recarregar(); detalhe.recarregar(); };

  const ctx: Contexto = { modo, fechado, periodoNome: periodo?.nome };
  const dados = mapao.dados;
  const emDetalhe = discId !== null && discId !== undefined;
  const pronto = !!dados && (!emDetalhe || !!detalhe.dados);
  const atualizando = mapao.carregando || (emDetalhe && detalhe.carregando) || (!!turmaId && !base.dados && !base.erro);

  const { colunas, linhas } = useMemo<{ colunas: Col[]; linhas: Linha[] }>(() => {
    if (!dados) return { colunas: [], linhas: [] };
    if (emDetalhe && detalhe.dados) return { colunas: colunasDaDisciplina(detalhe.dados.avs, ctx), linhas: linhasDaDisciplina(dados.todos, discId!, detalhe.dados.avs, detalhe.dados.notas, ctx, CASAS) };
    return { colunas: colunasGerais(disciplinas), linhas: linhasGerais(dados.todos, disciplinas, CASAS) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dados, detalhe.dados, discId, modo, fechado, periodo?.nome]);

  const abaixo = linhas.filter((l) => l.motivo?.startsWith("Abaixo")).length;
  const faltosos = linhas.filter((l) => l.motivo?.includes("Faltas")).length;

  const executar = async (chaves: string[], fazer: () => Promise<unknown>, ok: string) => {
    setPendentes((p) => new Set([...p, ...chaves]));
    try { await enviarEscrita("Nota", fazer); toast(ok, "sucesso"); invalidar(turmaId!); recarregar(); }
    catch (e) { toast(erroDeEscrita(e), "erro"); }
    finally { setPendentes((p) => { const n = new Set(p); chaves.forEach((c) => n.delete(c)); return n; }); }
  };

  const onEditar = (linha: Linha, col: Col, texto: string): string | null => {
    if (!online) return "Sem conexão. Lançar notas precisa de internet.";
    if (!pronto || atualizando || !detalhe.dados || !turmaId || !periodoId || !discId) return "Aguarde o mapão terminar de atualizar.";
    const { avs, notas } = detalhe.dados;
    const direta = avs.find((a) => a.nome === NOME_MEDIA_DIRETA);
    const ehMedia = col.id === "media";
    const avId = ehMedia ? direta?.id : Number(col.id.slice(3));
    const celula = linha.celulas[colunas.findIndex((c) => c.id === col.id)];
    const atual = avId ? notas.get(avId)?.get(linha.matriculaId) : undefined;
    const maximo = (direta ?? avs.find((a) => a.id === avId) ?? avs[0])?.valorMaximo ?? 10; // o servidor valida o limite de verdade
    const ed = lerEdicao(texto, ehMedia ? (atual && !atual.anulada ? atual.valor : undefined) : celula?.bruto, maximo);
    const chave = `${linha.id}:${col.id}`;
    if (ed.tipo === "erro") return ed.mensagem;
    if (ed.tipo === "nada") return null;
    if (ed.tipo === "limpar") {
      if (!avId || !atual || atual.anulada) return ehMedia ? "Não há média direta para apagar: esta média vem das avaliações." : null;
      setAcao({ tipo: "desfazer", avaliacaoId: avId, matriculaId: linha.matriculaId, quem: linha.nome });
      return null;
    }
    if (modo === "gestao") {
      if (!avId) return null;
      setAcao({ tipo: "gestao", avaliacaoId: avId, matriculaId: linha.matriculaId, valor: ed.valor, versao: atual?.versao ?? null, quem: linha.nome });
      return null;
    }
    if (ehMedia) void executar([chave], () => lancarMediaDireta({ turmaId, disciplinaId: discId, periodoId, medias: [{ matriculaId: linha.matriculaId, valor: ed.valor, versaoEsperada: atual?.versao ?? null }] }), "Média salva.");
    else if (avId) void executar([chave], () => lancarNota(avId, linha.matriculaId, { valor: ed.valor, versaoEsperada: atual?.versao ?? null }), "Nota salva.");
    return null;
  };

  const exportar = async (formato: FormatoExportacao) => {
    if (!turmaId || !periodoId) return;
    setArquivo(formato);
    try {
      const bytes = await exportarMapao({ turmaId, periodoId, formato });
      const ext = formato === "Pdf" ? "pdf" : "xlsx";
      await entregarArquivo(`mapao-${turmaId}-${periodoId}.${ext}`, bytes, formato === "Pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      toast("Arquivo gerado.", "sucesso");
    } catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setArquivo(null); }
  };

  const mudarPeriodo = async (corpo: () => Promise<unknown>, ok: string) => {
    setFechando(true);
    try { await corpo(); toast(ok, "sucesso"); invalidar(turmaId!); base.recarregar(); recarregar(); setAcao(null); }
    catch (e) { toast(erroDeEscrita(e), "erro"); setAcao(null); } finally { setFechando(false); }
  };
  const gestaoFecha = perfil !== "professor" && perfil !== "coordenacao" && (podeFazer(funcoes, "Diretor") || podeFazer(funcoes, "TI") || podeFazer(funcoes, "Secretaria"));
  const gestaoReabre = perfil === "direcao" && podeFazer(funcoes, "Diretor");

  const turmaOpcao: Opcao = base.dados?.turma ? { id: base.dados.turma.id!, name: base.dados.turma.nomeExibido ?? "" } : null;
  const discOpcao: Opcao = emDetalhe ? { id: discId!, name: disciplinas.find((d) => d.id === discId)?.nome ?? "" } : { id: 0, name: "Todas as disciplinas" };
  const resumoFiltros = [turmaOpcao?.name, discOpcao.name, periodo?.nome].filter(Boolean).join(" · ");
  const mostrarFiltros = largo || filtros || !turmaId;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.fundo }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
      <View style={{ padding: largo ? espaco.xl : espaco.lg, gap: espaco.md, paddingBottom: espaco.md }}>
        <Texto variante="titulo">Lançamento de notas</Texto>
        {!largo && turmaId ? <Botao rotulo={filtros ? "Recolher filtros" : `Turma, disciplina e período: ${resumoFiltros || "escolher"}`} variante="secundario" onPress={() => setFiltros((f) => !f)} /> : null}
        {mostrarFiltros ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.md }}>
            {anos.anos.length > 1 ? <View style={{ flexBasis: 140, flexGrow: 0 }}><SeletorAno ano={anos.ano} anos={anos.anos} onChange={(a) => { anos.escolher(a); setTurmaId(null); }} /></View> : null}
            <View style={{ flexGrow: 1, flexBasis: 200 }}>
              <Escolha rotulo="Turma" valor={turmaOpcao} placeholder="Escolha a turma" buscar={buscaTurmas(anos.ano?.id)}
                onChange={(o) => { setTurmaId(Number(o.id)); setPeriodoSel(null); setDiscSel(undefined); if (!largo) setFiltros(false); }} />
            </View>
            <View style={{ flexGrow: 1, flexBasis: 200 }}>
              <Escolha rotulo="Disciplina" valor={turmaId ? discOpcao : null} buscavel={false} desabilitado={!dados} onChange={(o) => setDiscSel(o.id === 0 ? null : Number(o.id))}
                buscar={async (page) => (page > 1 ? [] : [{ id: 0, name: "Todas as disciplinas" }, ...disciplinas.map((d) => ({ id: d.id!, name: d.nome ?? "" }))])} />
            </View>
            <View style={{ flexGrow: 1, flexBasis: 200 }}>
              <Escolha rotulo="Período" valor={periodo ? { id: periodo.id!, name: `${periodo.nome}${fechado ? " (fechado)" : ""}` } : null} buscavel={false} desabilitado={!esquema} onChange={(o) => setPeriodoSel(Number(o.id))}
                buscar={async (page) => (page > 1 ? [] : periodos.map((p) => ({ id: p.id!, name: `${p.nome}${p.situacao === "Fechado" ? " (fechado)" : ""}` })))} />
            </View>
          </View>
        ) : null}
        <AvisoSemRede />
        {periodo ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: espaco.sm }}>
            <Texto variante="corpoForte" cor={fechado ? "erro" : "texto"}>{fechado ? "Período fechado" : "Período aberto"}</Texto>
            {dados ? <Texto cor="textoSuave">· média mínima {formatarNumero(dados.notaMinima, CASAS)} · frequência mínima {formatarNumero(dados.frequenciaMinima, 0)}%</Texto> : null}
            <View style={{ flex: 1 }} />
            {gestaoFecha && !fechado ? <Botao rotulo="Fechar período" variante="secundario" onPress={() => setAcao({ tipo: "fechar" })} /> : null}
            {gestaoReabre && fechado ? <Botao rotulo="Reabrir período" variante="secundario" onPress={() => setAcao({ tipo: "reabrir" })} /> : null}
            <Botao rotulo="PDF" variante="fantasma" descricao="Exportar o mapão em PDF" carregando={arquivo === "Pdf"} desabilitado={!pronto || !online} onPress={() => void exportar("Pdf")} />
            <Botao rotulo="Excel" variante="fantasma" descricao="Exportar o mapão em Excel" carregando={arquivo === "Xlsx"} desabilitado={!pronto || !online} onPress={() => void exportar("Xlsx")} />
          </View>
        ) : null}
        {fechado ? <Superficie tom="alt" accessibilityRole="alert"><Texto variante="corpoForte">Notas e chamadas deste período estão travadas.</Texto><Texto cor="textoSuave">Toque numa célula para ver o motivo. Quem reabre é a Direção, com justificativa.</Texto></Superficie> : null}
        {pronto && linhas.length > 0 ? (
          <Texto cor="textoSuave" accessibilityLiveRegion="polite">
            {linhas.length} {linhas.length === 1 ? "aluno" : "alunos"} · {abaixo} abaixo da média · {faltosos} com faltas acima do limite{atualizando ? " · atualizando…" : ""}
          </Texto>
        ) : null}
        {avisoGrade ? <Superficie tom="alt" accessibilityRole="alert"><Texto>{avisoGrade}</Texto><Botao rotulo="Entendi" variante="fantasma" onPress={() => setAvisoGrade(null)} /></Superficie> : null}
      </View>

      <View style={{ height: Math.max(360, alturaJanela * 0.65) }}>
        {!turmaId ? <View style={{ padding: espaco.lg }}><Superficie><EstadoVazio titulo="Escolha uma turma" descricao="O mapão mostra notas, faltas e frequência de cada aluno no período." /></Superficie></View>
          : base.erro ? <View style={{ padding: espaco.lg }}><EstadoErro mensagem={base.erro} onTentar={base.recarregar} /></View>
          : base.dados && !esquema ? <View style={{ padding: espaco.lg }}><Superficie><EstadoVazio titulo="Esta turma ainda não tem períodos" descricao="A secretaria define os períodos (bimestres, trimestres) no calendário." /></Superficie></View>
          : mapao.erro && !dados ? <View style={{ padding: espaco.lg }}><EstadoErro mensagem={mapao.erro} onTentar={recarregar} /></View>
          : detalhe.erro && emDetalhe && !detalhe.dados ? <View style={{ padding: espaco.lg }}><EstadoErro mensagem={detalhe.erro} onTentar={recarregar} /></View>
          : !pronto ? <View style={{ padding: espaco.lg }}><Carregando rotulo="Carregando o mapão" linhas={5} /></View>
          : linhas.length === 0 ? <View style={{ padding: espaco.lg }}><Superficie><EstadoVazio titulo="Nenhum aluno enturmado" descricao="Quando houver matrículas ativas na turma, elas aparecem aqui." /></Superficie></View>
          : emDetalhe && colunas.every((c) => !c.id.startsWith("av:")) && !detalhe.dados?.avs.length ? (
            <View style={{ padding: espaco.lg }}><Superficie><EstadoVazio titulo="Nenhuma avaliação neste período" descricao="A escola define as avaliações de cada período (Av1, Trabalho...). Você ainda pode lançar a média direta." /></Superficie></View>
          ) : (
            <View style={{ flex: 1, opacity: atualizando ? 0.6 : 1 }}>
              <GradeMapao tituloLinhas="Aluno" colunas={colunas} linhas={linhas} pendentes={pendentes} onEditar={onEditar} onAviso={setAvisoGrade} />
            </View>
          )}
      </View>

      <DialogoMotivo aberto={acao?.tipo === "gestao"} titulo="Corrigir nota" rotulo="Corrigir nota"
        explicacao={acao?.tipo === "gestao" ? `Você vai mudar a nota de ${acao.quem} para ${formatarNumero(acao.valor, CASAS)}. O professor é avisado e o histórico guarda o motivo.` : ""}
        onFechar={() => setAcao(null)}
        onConfirmar={async (motivo) => { if (acao?.tipo !== "gestao") return; const a = acao; await enviarEscrita("Nota", () => corrigirNotaGestao(a.avaliacaoId, a.matriculaId, { valor: a.valor, motivo, versaoEsperada: a.versao })); toast("Nota corrigida.", "sucesso"); invalidar(turmaId!); recarregar(); setAcao(null); }} />
      <DialogoMotivo aberto={acao?.tipo === "desfazer"} titulo="Desfazer nota" rotulo="Desfazer nota" variante="destrutivo"
        explicacao={acao?.tipo === "desfazer" ? `A nota de ${acao.quem} sai do cálculo e o histórico guarda quem desfez e por quê. Você pode lançar de novo depois.` : ""}
        onFechar={() => setAcao(null)}
        onConfirmar={async (motivo) => { if (acao?.tipo !== "desfazer") return; const a = acao; await enviarEscrita("Nota", () => desfazerNota(a.avaliacaoId, a.matriculaId, motivo)); toast("Nota desfeita.", "sucesso"); invalidar(turmaId!); recarregar(); setAcao(null); }} />
      <DialogoMotivo aberto={acao?.tipo === "reabrir"} titulo="Reabrir período" rotulo="Reabrir período"
        explicacao={`Reabrir ${periodo?.nome ?? "o período"} libera de novo notas e chamadas para toda a escola neste esquema. O motivo e o seu nome ficam na auditoria.`}
        onFechar={() => setAcao(null)}
        onConfirmar={async (motivo) => { if (!esquema || !periodoId) return; await mudarPeriodo(() => reabrirPeriodo(esquema.id!, periodoId, motivo), "Período reaberto."); }} />
      <ConfirmDialog aberto={acao?.tipo === "fechar"} titulo="Fechar período" rotuloConfirmar="Fechar período" carregando={fechando}
        mensagem={`Ao fechar ${periodo?.nome ?? "o período"}, ficam travados para todas as turmas deste esquema: lançar e corrigir notas, e registrar ou corrigir chamadas. Só a Direção pode reabrir, com justificativa. Confira o mapão antes de continuar.`}
        onCancelar={() => setAcao(null)} onConfirmar={() => { if (esquema && periodoId) void mudarPeriodo(() => fecharPeriodo(esquema.id!, periodoId), "Período fechado."); }} />
    </ScrollView>
  );
}
