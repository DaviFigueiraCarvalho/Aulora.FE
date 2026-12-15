import { useState } from "react";
import { View } from "react-native";
import { ErroApi } from "@/api/client";
import { cancelarMatricula, listarEnturmados, matricular, remanejar, type Enturmado } from "@/api/secretaria";
import { useUsuario } from "@/auth/sessao";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto, useToast, type SmartSelectOption } from "@/ui";
import { Escolha, Estado, Linha, Lista, Paginador, SeletorAno, buscaAlunos, buscaTurmas, useAnoLetivo, useCarga, useDebounce } from "./comum";
import { CODIGO_ALUNO_COM_DEBITO, CODIGO_TURMA_LOTADA, distribuirErro, isoParaBr, podeGerirSecretaria, podeLiberar } from "./regras";

interface Bloqueio { codigo: string; msg: string }

/** 409 de vaga/débito: explica e, para Direção/TI, pede o motivo para liberar. Secretaria é orientada a chamar a direção. */
function PainelLiberacao({ bloqueio, motivo, onMotivo }: { bloqueio: Bloqueio; motivo: string; onMotivo: (v: string) => void }) {
  const { funcoes } = useUsuario();
  const debito = bloqueio.codigo === CODIGO_ALUNO_COM_DEBITO;
  return (
    <View style={{ gap: espaco.md }}>
      <EstadoErro titulo={debito ? "Aluno com débito pendente" : "Turma sem vagas"} mensagem={bloqueio.msg} />
      {podeLiberar(funcoes) ? (
        <Campo rotulo={debito ? "Motivo para liberar mesmo com débito" : "Motivo para liberar uma vaga acima do limite"} obrigatorio value={motivo} onChangeText={onMotivo} ajuda="Fica registrado na auditoria." />
      ) : (
        <Texto cor="textoSuave">{debito ? "Só a direção ou a TI pode liberar a matrícula de aluno com débito." : "Só a direção ou a TI pode liberar uma vaga acima do limite."} Peça a liberação e tente de novo.</Texto>
      )}
    </View>
  );
}
const ehBloqueio = (c?: string) => c === CODIGO_TURMA_LOTADA || c === CODIGO_ALUNO_COM_DEBITO;

export function NovaMatricula({ alunoInicial, turmaInicial, onFechar, onFeito }: {
  alunoInicial?: SmartSelectOption; turmaInicial?: SmartSelectOption; onFechar: () => void; onFeito: () => void;
}) {
  const toast = useToast();
  const { funcoes } = useUsuario();
  const anos = useAnoLetivo();
  const [aluno, setAluno] = useState<SmartSelectOption | null>(alunoInicial ?? null);
  const [turma, setTurma] = useState<SmartSelectOption | null>(turmaInicial ?? null);
  const [bloqueio, setBloqueio] = useState<Bloqueio | null>(null);
  const [liberar, setLiberar] = useState({ vaga: false, debito: false });
  const [motivos, setMotivos] = useState({ vaga: "", debito: "" });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const debito = bloqueio?.codigo === CODIGO_ALUNO_COM_DEBITO;
  const motivoAtual = bloqueio ? (debito ? motivos.debito : motivos.vaga) : "";

  async function enviar() {
    const e: Record<string, string> = {};
    if (!aluno) e.alunoId = "Escolha o aluno.";
    if (!turma) e.turmaId = "Escolha a turma.";
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    // Liberação confirmada pelo usuário neste passo: vale para a tentativa seguinte.
    const lib = bloqueio ? (debito ? { ...liberar, debito: true } : { ...liberar, vaga: true }) : liberar;
    if (bloqueio && !motivoAtual.trim()) { setGeral("Informe o motivo da liberação."); return; }
    setLiberar(lib);
    setEnviando(true);
    try {
      await matricular({ alunoId: Number(aluno!.id), turmaId: Number(turma!.id), liberarVaga: lib.vaga, motivoLiberacao: lib.vaga ? motivos.vaga.trim() : null, liberarDebito: lib.debito, motivoLiberacaoDebito: lib.debito ? motivos.debito.trim() : null });
      toast("Matrícula feita.", "sucesso"); onFeito();
    } catch (x) {
      if (x instanceof ErroApi && x.status === 409 && ehBloqueio(x.codigo)) setBloqueio({ codigo: x.codigo!, msg: x.titulo });
      else { const d = distribuirErro(x, { alunoId: /aluno já tem|aluno/i }); setErros(d.campos); setGeral(d.geral); setBloqueio(null); }
    } finally { setEnviando(false); }
  }
  const bloqueado = bloqueio && !podeLiberar(funcoes);
  return (
    <Dialogo aberto titulo="Nova matrícula" onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo={bloqueio ? (debito ? "Liberar e matricular" : "Liberar vaga e matricular") : "Matricular"} carregando={enviando} desabilitado={!!bloqueado} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <EstadoErro titulo="Não foi possível matricular" mensagem={geral} /> : null}
        <View>
          <Escolha rotulo="Aluno" obrigatorio valor={aluno} buscar={buscaAlunos} onChange={setAluno} desabilitado={!!alunoInicial || enviando} />
          {erros.alunoId ? <Texto variante="legenda" cor="erro">{erros.alunoId}</Texto> : null}
        </View>
        <SeletorAno ano={anos.ano} anos={anos.anos} onChange={(a) => { anos.escolher(a); setTurma(null); setBloqueio(null); }} />
        <View>
          <Escolha key={anos.ano?.id} rotulo="Turma" obrigatorio valor={turma} buscar={buscaTurmas(anos.ano?.id)} onChange={(o) => { setTurma(o); setBloqueio(null); setLiberar({ vaga: false, debito: liberar.debito }); }} desabilitado={!anos.ano || enviando} />
          {erros.turmaId ? <Texto variante="legenda" cor="erro">{erros.turmaId}</Texto> : null}
        </View>
        {bloqueio ? <PainelLiberacao bloqueio={bloqueio} motivo={motivoAtual} onMotivo={(v) => setMotivos((m) => (debito ? { ...m, debito: v } : { ...m, vaga: v }))} /> : null}
      </View>
    </Dialogo>
  );
}

function Remanejar({ e, anoId, onFechar, onFeito }: { e: Enturmado; anoId?: number; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [destino, setDestino] = useState<SmartSelectOption | null>(null);
  const [bloqueio, setBloqueio] = useState<Bloqueio | null>(null);
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    if (!destino) { setErro("Escolha a turma de destino."); return; }
    if (bloqueio && !motivo.trim()) { setErro("Informe o motivo da liberação."); return; }
    setEnviando(true); setErro(null);
    try { await remanejar(e.matriculaId!, { turmaId: Number(destino.id), liberarVaga: !!bloqueio, motivoLiberacao: bloqueio ? motivo.trim() : null }); toast("Aluno remanejado.", "sucesso"); onFeito(); }
    catch (x) {
      if (x instanceof ErroApi && x.status === 409 && x.codigo === CODIGO_TURMA_LOTADA) setBloqueio({ codigo: x.codigo, msg: x.titulo });
      else { setErro(distribuirErro(x).geral); setBloqueio(null); }
    } finally { setEnviando(false); }
  }
  const { funcoes } = useUsuario();
  return (
    <Dialogo aberto titulo={`Remanejar ${e.nome}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo={bloqueio ? "Liberar vaga e remanejar" : "Remanejar"} carregando={enviando} desabilitado={!!bloqueio && !podeLiberar(funcoes)} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto cor="textoSuave">O aluno leva a matrícula, as notas e as faltas já lançadas para a nova turma. A turma atual guarda o período em que ele esteve nela, e o histórico não se perde.</Texto>
        {erro ? <EstadoErro titulo="Não foi possível remanejar" mensagem={erro} /> : null}
        <Escolha key={anoId} rotulo="Turma de destino" obrigatorio valor={destino} buscar={buscaTurmas(anoId)} onChange={(o) => { setDestino(o); setBloqueio(null); }} desabilitado={enviando} />
        {bloqueio ? <PainelLiberacao bloqueio={bloqueio} motivo={motivo} onMotivo={setMotivo} /> : null}
      </View>
    </Dialogo>
  );
}

function Cancelar({ e, onFechar, onFeito }: { e: Enturmado; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [campo, setCampo] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    if (!motivo.trim()) { setCampo("Diga o motivo do cancelamento."); return; }
    setEnviando(true); setErro(null); setCampo(null);
    try { await cancelarMatricula(e.matriculaId!, motivo.trim()); toast("Matrícula cancelada.", "sucesso"); onFeito(); }
    catch (x) { const d = distribuirErro(x, { motivo: /motivo/i }); setCampo(d.campos.motivo ?? null); setErro(d.geral); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={`Cancelar matrícula de ${e.nome}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Manter matrícula" variante="fantasma" onPress={onFechar} /><Botao rotulo="Cancelar matrícula" variante="destrutivo" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto cor="textoSuave">O aluno sai da turma. Notas e faltas já lançadas continuam no histórico dele.</Texto>
        {erro ? <EstadoErro titulo="Não foi possível cancelar" mensagem={erro} /> : null}
        <Campo rotulo="Motivo" obrigatorio value={motivo} onChangeText={setMotivo} erro={campo} editable={!enviando} ajuda="Fica registrado na auditoria." />
      </View>
    </Dialogo>
  );
}

/** Alunos enturmados numa turma, com remanejar e cancelar (usado em Matrículas e no detalhe da turma). */
export function EnturmadosDaTurma({ turmaId, anoId, versao = 0, onMudou }: { turmaId: number; anoId?: number; versao?: number; onMudou?: () => void }) {
  const { funcoes } = useUsuario();
  const gere = podeGerirSecretaria(funcoes);
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const busca = useDebounce(q.trim());
  const [acao, setAcao] = useState<{ t: "remanejar" | "cancelar"; e: Enturmado } | null>(null);
  const { dados, erro, recarregar } = useCarga((s) => listarEnturmados(turmaId, pagina, busca, s), [turmaId, pagina, busca, versao]);
  const itens = (dados?.items ?? []).filter((x) => !x.fim);
  const feito = () => { setAcao(null); recarregar(); onMudou?.(); };
  const botoes = (e: Enturmado) => gere ? (
    <View style={{ flexDirection: "row", gap: espaco.sm, flexWrap: "wrap" }}>
      <Botao rotulo="Remanejar" icone="swap-horiz" variante="secundario" descricao={`Remanejar ${e.nome}`} onPress={() => setAcao({ t: "remanejar", e })} />
      <Botao rotulo="Cancelar matrícula" icone="person-remove" variante="fantasma" descricao={`Cancelar matrícula de ${e.nome}`} onPress={() => setAcao({ t: "cancelar", e })} />
    </View>
  ) : null;
  return (
    <View style={{ gap: espaco.md }}>
      <Campo rotulo="Buscar aluno na turma" value={q} onChangeText={(v) => { setQ(v); setPagina(1); }} />
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando alunos da turma" />
      {dados && !erro ? (itens.length === 0 ? (
        <Superficie><EstadoVazio titulo={busca ? "Nenhum aluno encontrado" : "Nenhum aluno nesta turma"} descricao={busca ? undefined : "Matricule alunos para começar."} /></Superficie>
      ) : (
        <>
          <Lista<Enturmado> linhas={itens} chave={(x) => x.matriculaId!} rotuloLinha={(x) => x.nome ?? ""}
            colunas={[
              { titulo: "Aluno", flex: 3, celula: (x) => <Texto variante="corpoForte" numberOfLines={1}>{x.nome}</Texto> },
              { titulo: "Na turma desde", celula: (x) => <Texto>{isoParaBr(x.inicio)}</Texto> },
              { titulo: "Situação", celula: (x) => <Texto cor={x.situacao === "Ativo" ? "texto" : "aviso"}>{x.situacao}</Texto> },
              { titulo: "", flex: 3, alinharDireita: true, celula: botoes },
            ]}
            cartao={(x) => (<><Texto variante="corpoForte">{x.nome}</Texto><Texto cor="textoSuave">Na turma desde {isoParaBr(x.inicio)}</Texto>{x.situacao !== "Ativo" ? <Texto variante="rotulo" cor="aviso">{x.situacao}</Texto> : null}{botoes(x)}</>)} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 50} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
      {acao?.t === "remanejar" ? <Remanejar e={acao.e} anoId={anoId} onFechar={() => setAcao(null)} onFeito={feito} /> : null}
      {acao?.t === "cancelar" ? <Cancelar e={acao.e} onFechar={() => setAcao(null)} onFeito={feito} /> : null}
    </View>
  );
}

/** Secretaria → Matrículas: escolha a turma, veja quem está nela, matricule, remaneje ou cancele. */
export function Matriculas() {
  useTelaSensivel();
  const { funcoes } = useUsuario();
  const anos = useAnoLetivo();
  const [turma, setTurma] = useState<SmartSelectOption | null>(null);
  const [nova, setNova] = useState(false);
  const [versao, setVersao] = useState(0);
  return (
    <Tela larga>
      <Linha>
        <View style={{ flexGrow: 1 }}><Texto variante="titulo">Matrículas</Texto></View>
        {podeGerirSecretaria(funcoes) ? <Botao rotulo="Nova matrícula" icone="how-to-reg" onPress={() => setNova(true)} /> : null}
      </Linha>
      <Estado erro={anos.erro} carregando={anos.carregando} onTentar={anos.recarregar} rotulo="Carregando anos letivos" />
      {anos.ano ? (
        <Linha>
          <SeletorAno ano={anos.ano} anos={anos.anos} onChange={(a) => { anos.escolher(a); setTurma(null); }} />
          <Escolha key={anos.ano.id} rotulo="Turma" valor={turma} buscar={buscaTurmas(anos.ano.id)} onChange={setTurma} placeholder="Escolha uma turma" />
        </Linha>
      ) : null}
      {turma ? <EnturmadosDaTurma turmaId={Number(turma.id)} anoId={anos.ano?.id} versao={versao} /> : anos.ano ? <Superficie><EstadoVazio titulo="Escolha uma turma" descricao="Aparecem os alunos matriculados nela, com remanejamento e cancelamento." /></Superficie> : null}
      {nova ? <NovaMatricula turmaInicial={turma ?? undefined} onFechar={() => setNova(false)} onFeito={() => { setNova(false); setVersao((v) => v + 1); }} /> : null}
    </Tela>
  );
}
