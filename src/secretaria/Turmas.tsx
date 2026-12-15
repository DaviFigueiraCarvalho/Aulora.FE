import { useState } from "react";
import { View } from "react-native";
import { ErroApi } from "@/api/client";
import { arquivarTurma, atualizarTurma, copiarTurmas, criarTurma, criarTurmasEmLote, exportarTurmas, listarTurmas, obterTurma, reativarTurma, type Turma } from "@/api/secretaria";
import { listarUsuarios } from "@/api/seguranca";
import { listarDisciplinas, listarDisciplinasDaTurma, salvarDisciplinasDaTurma, type TurmaDisciplina } from "@/api/pendente/turmaDisciplinas";
import { useUsuario } from "@/auth/sessao";
import { espaco } from "@/theme/tokens";
import { Botao, Caixa, Campo, ConfirmDialog, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto, useToast, type SmartSelectOption } from "@/ui";
import { Dado, Escolha, Estado, Linha, Lista, Paginador, SeletorAno, buscaSeries, useAnoLetivo, useCarga, useDebounce, useExportar } from "./comum";
import { EnturmadosDaTurma, NovaMatricula } from "./Matriculas";
import { distribuirErro, nomeDaTurma, podeGerirSecretaria, rotulosDoTexto } from "./regras";

const lotacao = (t: Turma) => `${t.ocupadas ?? 0}/${t.vagas ?? 0}${(t.vagas ?? 0) > 0 && (t.ocupadas ?? 0) >= (t.vagas ?? 0) ? " · lotada" : ""}`;

/** Secretaria e Coordenação → Turmas. Coordenação só consulta (os botões de gestão somem; o servidor decide). */
export function Turmas() {
  const [id, setId] = useState<number | null>(null);
  return id ? <Detalhe id={id} voltar={() => setId(null)} /> : <ListaTurmas abrir={setId} />;
}

function ListaTurmas({ abrir }: { abrir: (id: number) => void }) {
  const { funcoes } = useUsuario();
  const gere = podeGerirSecretaria(funcoes);
  const anos = useAnoLetivo();
  const [arquivadas, setArquivadas] = useState(false);
  const [q, setQ] = useState("");
  const [pagina, setPagina] = useState(1);
  const [dlg, setDlg] = useState<"nova" | "lote" | "copiar" | null>(null);
  const busca = useDebounce(q.trim());
  const anoId = anos.ano?.id;
  const { dados, erro, recarregar } = useCarga((s) => (anoId ? listarTurmas({ anoLetivoId: anoId, arquivada: arquivadas, q: busca, page: pagina }, s) : Promise.resolve(null)), [anoId, arquivadas, busca, pagina]);
  const { ocupado, exportar } = useExportar();
  const itens = dados?.items ?? [];
  const fechar = () => { setDlg(null); recarregar(); };

  return (
    <Tela larga>
      <Linha>
        <View style={{ flexGrow: 1 }}><Texto variante="titulo">Turmas</Texto></View>
        {anoId ? <Botao rotulo="Exportar CSV" icone="file-download" variante="fantasma" carregando={ocupado} onPress={() => void exportar(`turmas-${anos.ano?.ano}`, () => exportarTurmas(anoId))} /> : null}
        {gere ? <>
          <Botao rotulo="Copiar do ano anterior" variante="fantasma" onPress={() => setDlg("copiar")} />
          <Botao rotulo="Criar em lote" icone="library-add" variante="secundario" onPress={() => setDlg("lote")} />
          <Botao rotulo="Nova turma" icone="add" onPress={() => setDlg("nova")} />
        </> : null}
      </Linha>
      <Estado erro={anos.erro} carregando={anos.carregando} onTentar={anos.recarregar} rotulo="Carregando anos letivos" />
      {!anos.carregando && !anos.erro && !anos.ano ? <Superficie><EstadoVazio titulo="Nenhum ano letivo cadastrado" descricao="Cadastre o ano letivo antes de criar turmas." /></Superficie> : null}
      {anos.ano ? (
        <>
          <Linha>
            <SeletorAno ano={anos.ano} anos={anos.anos} onChange={(a) => { anos.escolher(a); setPagina(1); }} />
            <View style={{ flexGrow: 2, flexBasis: 240 }}><Campo rotulo="Buscar turma" value={q} onChangeText={(v) => { setQ(v); setPagina(1); }} /></View>
            <Caixa rotulo="Mostrar arquivadas" valor={arquivadas} onChange={(v) => { setArquivadas(v); setPagina(1); }} />
          </Linha>
          <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando turmas" />
          {dados && !erro ? (itens.length === 0 ? (
            <Superficie><EstadoVazio titulo={busca ? "Nenhuma turma encontrada" : arquivadas ? "Nenhuma turma arquivada" : `Nenhuma turma em ${anos.ano.ano}`} descricao={busca || arquivadas || !gere ? undefined : "Crie uma turma, várias de uma vez, ou copie a estrutura do ano anterior."} acao={gere && !busca && !arquivadas ? { rotulo: "Nova turma", onPress: () => setDlg("nova") } : undefined} /></Superficie>
          ) : (
            <>
              <Lista<Turma> linhas={itens} chave={(t) => t.id!} abrir={(t) => abrir(t.id!)} rotuloLinha={(t) => `Abrir turma ${t.nomeExibido}`}
                colunas={[
                  { titulo: "Turma", flex: 3, celula: (t) => <Texto variante="corpoForte" numberOfLines={1}>{t.nomeExibido}</Texto> },
                  { titulo: "Série", flex: 2, celula: (t) => <Texto>{t.serieNome}</Texto> },
                  { titulo: "Turno", celula: (t) => <Texto>{t.turno || "—"}</Texto> },
                  { titulo: "Alunos / vagas", celula: (t) => <Texto>{lotacao(t)}</Texto> },
                  { titulo: "Situação", celula: (t) => <Texto cor={t.arquivada ? "textoSuave" : "texto"}>{t.arquivada ? "Arquivada" : "Ativa"}</Texto> },
                ]}
                cartao={(t) => (<><Texto variante="corpoForte">{t.nomeExibido}</Texto><Texto cor="textoSuave">{[t.serieNome, t.turno, lotacao(t)].filter(Boolean).join(" · ")}{t.arquivada ? " · arquivada" : ""}</Texto></>)} />
              <Paginador pagina={pagina} tamanho={dados.pageSize ?? 25} total={dados.total ?? itens.length} onMudar={setPagina} />
            </>
          )) : null}
        </>
      ) : null}
      {dlg === "nova" && anoId ? <FormTurma anoId={anoId} onFechar={() => setDlg(null)} onFeito={fechar} /> : null}
      {dlg === "lote" && anoId ? <Lote anoId={anoId} ano={anos.ano!.ano!} onFechar={() => setDlg(null)} onFeito={fechar} /> : null}
      {dlg === "copiar" && anos.ano ? <Copiar destino={anos.ano} anos={anos.anos} onFechar={() => setDlg(null)} onFeito={fechar} /> : null}
    </Tela>
  );
}

/** Criar (com série) ou editar (série não muda). Mostra o nome que será exibido antes de salvar. */
function FormTurma({ anoId, turma, onFechar, onFeito }: { anoId?: number; turma?: Turma; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [serie, setSerie] = useState<SmartSelectOption | null>(turma ? { id: turma.serieId!, name: turma.serieNome ?? "" } : null);
  const [rotulo, setRotulo] = useState(turma?.rotulo ?? "");
  const [pers, setPers] = useState(turma?.nomePersonalizado ?? "");
  const [vagas, setVagas] = useState(turma ? String(turma.vagas) : "");
  const [turno, setTurno] = useState(turma?.turno ?? "");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const nVagas = Number(vagas);

  async function enviar() {
    const e: Record<string, string> = {};
    if (!turma && !serie) e.serieId = "Escolha a série.";
    if (!rotulo.trim()) e.rotulo = "Informe o rótulo, por exemplo A ou Manhã 1.";
    if (!Number.isInteger(nVagas) || nVagas < 1) e.vagas = "Informe o número de vagas (1 ou mais).";
    else if (turma && nVagas < (turma.ocupadas ?? 0)) e.vagas = `Já há ${turma.ocupadas} alunos; as vagas não podem ser menos que isso.`;
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    setEnviando(true);
    const base = { rotulo: rotulo.trim(), nomePersonalizado: pers.trim() || null, vagas: nVagas, turno: turno.trim() || null };
    try {
      if (turma) await atualizarTurma(turma.id!, base); else await criarTurma({ ...base, anoLetivoId: anoId!, serieId: Number(serie!.id) });
      toast(turma ? "Turma atualizada." : "Turma criada.", "sucesso"); onFeito();
    } catch (x) { const d = distribuirErro(x, { rotulo: /r[óo]tulo|j[áa] existe|duplicad/i, vagas: /vaga/i }); setErros(d.campos); setGeral(d.geral); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={turma ? "Editar turma" : "Nova turma"} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo={turma ? "Salvar" : "Criar turma"} carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <EstadoErro titulo="Não foi possível salvar" mensagem={geral} /> : null}
        <View>
          <Escolha rotulo="Série" obrigatorio valor={serie} buscar={buscaSeries} onChange={setSerie} desabilitado={!!turma || enviando} />
          {erros.serieId ? <Texto variante="legenda" cor="erro">{erros.serieId}</Texto> : null}
        </View>
        <Campo rotulo="Rótulo" obrigatorio ajuda="Texto livre: A, B, Manhã 1…" value={rotulo} onChangeText={setRotulo} erro={erros.rotulo} editable={!enviando} />
        <Campo rotulo="Nome personalizado" ajuda="Opcional. Se preencher, substitui o nome gerado." value={pers} onChangeText={setPers} erro={erros.nomePersonalizado} editable={!enviando} />
        <Superficie tom="suave"><Texto variante="legenda" cor="textoSuave">Nome que aparece nas telas e documentos</Texto><Texto variante="corpoForte">{serie && rotulo.trim() ? nomeDaTurma(serie.name, rotulo, pers) : pers.trim() || "Escolha a série e o rótulo"}</Texto></Superficie>
        <Linha>
          <View style={{ flexGrow: 1, flexBasis: 120 }}><Campo rotulo="Vagas" obrigatorio keyboardType="number-pad" value={vagas} onChangeText={(v) => setVagas(v.replace(/\D/g, ""))} erro={erros.vagas} editable={!enviando} /></View>
          <View style={{ flexGrow: 1, flexBasis: 160 }}><Campo rotulo="Turno" ajuda="Opcional." value={turno} onChangeText={setTurno} erro={erros.turno} editable={!enviando} /></View>
        </Linha>
      </View>
    </Dialogo>
  );
}

function Lote({ anoId, ano, onFechar, onFeito }: { anoId: number; ano: number; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [todas, setTodas] = useState(false);
  const [serie, setSerie] = useState<SmartSelectOption | null>(null);
  const [texto, setTexto] = useState("");
  const [vagas, setVagas] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const rotulos = rotulosDoTexto(texto);
  async function enviar() {
    const e: Record<string, string> = {};
    if (!todas && !serie) e.serieId = "Escolha a série ou marque todas.";
    if (rotulos.length === 0) e.rotulos = "Informe ao menos um rótulo.";
    const n = Number(vagas);
    if (!Number.isInteger(n) || n < 1) e.vagas = "Informe as vagas por turma (1 ou mais).";
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    setEnviando(true);
    try {
      const r = await criarTurmasEmLote({ anoLetivoId: anoId, todasAsSeries: todas, serieId: todas ? null : Number(serie!.id), rotulos, vagas: n });
      toast(`${r.length} ${r.length === 1 ? "turma criada" : "turmas criadas"}.`, "sucesso"); onFeito();
    } catch (x) { const d = distribuirErro(x, { rotulos: /r[óo]tulo|j[áa] existe|duplicad/i }); setErros(d.campos); setGeral(d.geral); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={`Criar turmas em lote — ${ano}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Criar turmas" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <EstadoErro titulo="Não foi possível criar" mensagem={geral} /> : null}
        <Caixa rotulo="Todas as séries" valor={todas} onChange={setTodas} />
        {!todas ? <View><Escolha rotulo="Série" obrigatorio valor={serie} buscar={buscaSeries} onChange={setSerie} />{erros.serieId ? <Texto variante="legenda" cor="erro">{erros.serieId}</Texto> : null}</View> : null}
        <Campo rotulo="Rótulos" obrigatorio ajuda="Separe por vírgula: A, B, C" value={texto} onChangeText={setTexto} erro={erros.rotulos} editable={!enviando} />
        <Campo rotulo="Vagas por turma" obrigatorio keyboardType="number-pad" value={vagas} onChangeText={(v) => setVagas(v.replace(/\D/g, ""))} erro={erros.vagas} editable={!enviando} />
        <Superficie tom="suave"><Texto>{rotulos.length === 0 ? "Informe os rótulos para ver o que será criado." : todas ? `Cada série ganha ${rotulos.length} ${rotulos.length === 1 ? "turma" : "turmas"}: ${rotulos.join(", ")}. Turmas que já existem são recusadas.` : serie ? `Serão criadas: ${rotulos.map((r) => nomeDaTurma(serie.name, r)).join(", ")}.` : "Escolha a série."}</Texto></Superficie>
      </View>
    </Dialogo>
  );
}

function Copiar({ destino, anos, onFechar, onFeito }: { destino: { id?: number; ano?: number }; anos: readonly { id?: number; ano?: number }[]; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const anterior = anos.find((a) => a.ano === (destino.ano ?? 0) - 1) ?? null;
  const [origem, setOrigem] = useState<SmartSelectOption | null>(anterior ? { id: anterior.id!, name: String(anterior.ano) } : null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const possiveis = anos.filter((a) => a.id !== destino.id);
  async function enviar() {
    if (!origem) { setErro("Escolha o ano de origem."); return; }
    setEnviando(true); setErro(null);
    try {
      const r = await copiarTurmas(Number(origem.id), destino.id!);
      toast(`${r.criadas} ${r.criadas === 1 ? "turma criada" : "turmas criadas"}${r.jaExistiam ? `; ${r.jaExistiam} já existiam` : ""}.`, "sucesso"); onFeito();
    } catch (x) { setErro(distribuirErro(x).geral); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={`Copiar turmas para ${destino.ano}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Copiar turmas" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto cor="textoSuave">Copia só a estrutura (séries, rótulos, vagas e turnos). Os alunos não vão junto: eles são matriculados de novo. Turmas que já existem em {destino.ano} não são duplicadas.</Texto>
        {erro ? <EstadoErro titulo="Não foi possível copiar" mensagem={erro} /> : null}
        <Escolha rotulo="Copiar de" obrigatorio valor={origem} buscavel={false} buscar={async (p) => (p > 1 ? [] : possiveis.map((a) => ({ id: a.id!, name: String(a.ano) })))} onChange={setOrigem} />
      </View>
    </Dialogo>
  );
}

function Detalhe({ id, voltar }: { id: number; voltar: () => void }) {
  const { funcoes } = useUsuario();
  const gere = podeGerirSecretaria(funcoes);
  const toast = useToast();
  const { dados: t, erro, recarregar } = useCarga((s) => obterTurma(id, s), [id]);
  const [editar, setEditar] = useState(false);
  const [arquivar, setArquivar] = useState(false);
  const [matricular, setMatricular] = useState(false);
  const [versao, setVersao] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  async function alternar() {
    if (!t) return;
    setOcupado(true);
    try { await (t.arquivada ? reativarTurma(id) : arquivarTurma(id)); toast(t.arquivada ? "Turma reativada." : "Turma arquivada.", "sucesso"); setArquivar(false); recarregar(); }
    catch (x) { toast(distribuirErro(x).geral ?? "", "erro"); setArquivar(false); } finally { setOcupado(false); }
  }
  return (
    <Tela larga>
      <Linha><Botao rotulo="Voltar para as turmas" variante="fantasma" onPress={voltar} /></Linha>
      <Estado erro={erro} carregando={t === null} onTentar={recarregar} rotulo="Carregando turma" />
      {t && !erro ? (
        <>
          <Linha>
            <View style={{ flexGrow: 1 }}><Texto variante="titulo">{t.nomeExibido}</Texto><Texto cor="textoSuave">{t.serieNome}{t.arquivada ? " · arquivada" : ""}</Texto></View>
            {gere ? <>
              <Botao rotulo="Editar" variante="secundario" onPress={() => setEditar(true)} />
              <Botao rotulo={t.arquivada ? "Reativar" : "Arquivar"} variante="secundario" onPress={() => setArquivar(true)} />
              {!t.arquivada ? <Botao rotulo="Matricular aluno" onPress={() => setMatricular(true)} /> : null}
            </> : null}
          </Linha>
          <Superficie><Linha><Dado rotulo="Rótulo" valor={t.rotulo} /><Dado rotulo="Nome personalizado" valor={t.nomePersonalizado} /><Dado rotulo="Turno" valor={t.turno} /><Dado rotulo="Alunos / vagas" valor={lotacao(t)} /></Linha></Superficie>
          <Texto variante="subtitulo">Alunos</Texto>
          <EnturmadosDaTurma turmaId={id} anoId={t.anoLetivoId} versao={versao} onMudou={recarregar} />
          <Disciplinas turmaId={id} gere={gere && !t.arquivada} />
          {editar ? <FormTurma turma={t} onFechar={() => setEditar(false)} onFeito={() => { setEditar(false); recarregar(); }} /> : null}
          {matricular ? <NovaMatricula turmaInicial={{ id, name: t.nomeExibido ?? "" }} onFechar={() => setMatricular(false)} onFeito={() => { setMatricular(false); setVersao((v) => v + 1); recarregar(); }} /> : null}
          <ConfirmDialog aberto={arquivar} titulo={t.arquivada ? "Reativar turma?" : "Arquivar turma?"} variante={t.arquivada ? "primario" : "destrutivo"}
            mensagem={t.arquivada ? "A turma volta a aparecer nas listas e a receber alunos." : "A turma deixa de receber alunos e sai das listas de trabalho. Alunos, notas e faltas continuam guardados, e dá para reativar depois."}
            rotuloConfirmar={t.arquivada ? "Reativar turma" : "Arquivar turma"} carregando={ocupado} onConfirmar={() => void alternar()} onCancelar={() => setArquivar(false)} />
        </>
      ) : null}
    </Tela>
  );
}

/** CONTRATO PENDENTE (ENDPOINTS_PENDENTES.md): disciplinas, professor e carga horária por turma. Sem a rota no servidor, a tela diz isso em vez de inventar dados. */
function Disciplinas({ turmaId, gere }: { turmaId: number; gere: boolean }) {
  const toast = useToast();
  const [versao, setVersao] = useState(0);
  const { dados, erro, recarregar } = useCarga(async (s) => {
    try { return { itens: await listarDisciplinasDaTurma(turmaId, s), indisponivel: false }; }
    catch (e) { if (e instanceof ErroApi && (e.status === 404 || e.status === 405)) return { itens: [] as TurmaDisciplina[], indisponivel: true }; throw e; }
  }, [turmaId, versao]);
  const [disc, setDisc] = useState<SmartSelectOption | null>(null);
  const [prof, setProf] = useState<SmartSelectOption | null>(null);
  const [carga, setCarga] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const itens = dados?.itens ?? [];
  const entrada = (l: TurmaDisciplina[]) => l.map((i) => ({ disciplinaId: i.disciplinaId, professorId: i.professorId ?? null, cargaHoraria: i.cargaHoraria ?? null }));
  async function salvar(l: { disciplinaId: number; professorId: number | null; cargaHoraria: number | null }[]) {
    setEnviando(true); setMsg(null);
    try { await salvarDisciplinasDaTurma(turmaId, l); toast("Disciplinas da turma salvas.", "sucesso"); setDisc(null); setProf(null); setCarga(""); setVersao((v) => v + 1); }
    catch (x) { setMsg(distribuirErro(x).geral); } finally { setEnviando(false); }
  }
  function adicionar() {
    const n = carga.trim() ? Number(carga) : null;
    if (!disc) { setMsg("Escolha a disciplina."); return; }
    if (n != null && (!Number.isInteger(n) || n < 1)) { setMsg("A carga horária deve ser um número inteiro de horas."); return; }
    if (itens.some((i) => i.disciplinaId === disc.id)) { setMsg("Essa disciplina já está na turma."); return; }
    void salvar([...entrada(itens), { disciplinaId: Number(disc.id), professorId: prof ? Number(prof.id) : null, cargaHoraria: n }]);
  }
  return (
    <View style={{ gap: espaco.md }}>
      <Texto variante="subtitulo">Disciplinas e professores</Texto>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando disciplinas da turma" />
      {dados?.indisponivel ? <Superficie><EstadoVazio titulo="Ainda não disponível no servidor" descricao="A atribuição de disciplinas, professores e carga horária por turma depende de um endpoint que o servidor ainda não oferece." /></Superficie> : null}
      {dados && !dados.indisponivel ? (
        <Superficie><View style={{ gap: espaco.md }}>
          {itens.length === 0 ? <Texto cor="textoSuave">Nenhuma disciplina atribuída a esta turma.</Texto> : itens.map((i) => (
            <Linha key={i.disciplinaId}>
              <Dado rotulo="Disciplina" valor={i.disciplina} /><Dado rotulo="Professor" valor={i.professor} /><Dado rotulo="Carga horária" valor={i.cargaHoraria ? `${i.cargaHoraria} h` : null} />
              {gere ? <Botao rotulo="Remover" variante="fantasma" descricao={`Remover ${i.disciplina}`} carregando={enviando} onPress={() => void salvar(entrada(itens.filter((x) => x.disciplinaId !== i.disciplinaId)))} /> : null}
            </Linha>
          ))}
          {gere ? (
            <View style={{ gap: espaco.md }}>
              {msg ? <EstadoErro titulo="Não foi possível salvar" mensagem={msg} /> : null}
              <Linha>
                <Escolha rotulo="Disciplina" valor={disc} onChange={setDisc} buscar={async (p, q) => ((await listarDisciplinas(q, p)).items ?? []).map((d) => ({ id: d.id!, name: d.nome ?? "" }))} />
                <Escolha rotulo="Professor" valor={prof} onChange={setProf} placeholder="Sem professor" buscar={async (p, q) => ((await listarUsuarios(q)).items ?? []).slice((p - 1) * 20, p * 20).map((u) => ({ id: u.id!, name: u.nome ?? "" }))} />
                <View style={{ flexBasis: 120, flexGrow: 1 }}><Campo rotulo="Carga horária (h)" keyboardType="number-pad" value={carga} onChangeText={(v) => setCarga(v.replace(/\D/g, ""))} /></View>
              </Linha>
              <Linha><Botao rotulo="Adicionar disciplina" variante="secundario" carregando={enviando} onPress={adicionar} /></Linha>
            </View>
          ) : null}
        </View></Superficie>
      ) : null}
    </View>
  );
}
