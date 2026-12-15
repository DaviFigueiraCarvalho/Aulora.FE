import { useState } from "react";
import { View } from "react-native";
import { atualizarAluno, criarAluno, exportarAlunos, listarAlunos, listarMatriculasDoAluno, obterAluno, obterTurma, type Aluno, type AlunoRequest, type AlunoResumo, type Responsavel, type SituacaoAluno } from "@/api/secretaria";
import { useUsuario } from "@/auth/sessao";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, EstadoVazio, Icone, Superficie, Tela, Texto, useToast } from "@/ui";
import { useTema } from "@/theme/ThemeProvider";
import { Dado, Escolha, Estado, Linha, Lista, Paginador, buscaLista, useAnoLetivo, useCarga, useDebounce, useExportar } from "./comum";
import { NovaMatricula } from "./Matriculas";
import { SITUACOES, cpfConfere, dataBrParaIso, distribuirErro, isoParaBr, mascaraCpf, mascaraData, podeGerirSecretaria, soDigitos } from "./regras";

const cpfOculto = (cpf?: string | null) => (cpf ? `•••.•••.•••-${soDigitos(cpf).slice(-2)}` : "");
const idade = (iso?: string) => (iso ? Math.floor((Date.now() - new Date(iso).getTime()) / 31557600000) : null);

type Modo = { t: "lista" } | { t: "ficha"; id: number } | { t: "form"; id?: number };

/** Secretaria → Alunos: lista paginada, ficha e formulário. CPF só mascarado na lista; inteiro só na ficha, sob demanda. */
export function Alunos() {
  useTelaSensivel();
  const [modo, setModo] = useState<Modo>({ t: "lista" });
  if (modo.t === "ficha") return <Ficha id={modo.id} voltar={() => setModo({ t: "lista" })} editar={() => setModo({ t: "form", id: modo.id })} />;
  if (modo.t === "form") return <Formulario id={modo.id} cancelar={() => setModo(modo.id ? { t: "ficha", id: modo.id } : { t: "lista" })} salvo={(id) => setModo({ t: "ficha", id })} />;
  return <ListaAlunos abrir={(id) => setModo({ t: "ficha", id })} novo={() => setModo({ t: "form" })} />;
}

function ListaAlunos({ abrir, novo }: { abrir: (id: number) => void; novo: () => void }) {
  const { funcoes } = useUsuario();
  const gere = podeGerirSecretaria(funcoes);
  const [q, setQ] = useState("");
  const [sit, setSit] = useState<{ id: number | string; name: string } | null>(null);
  const [pagina, setPagina] = useState(1);
  const busca = useDebounce(q.trim());
  const situacao = sit && sit.id !== 0 ? SITUACOES[Number(sit.id) - 1] : undefined;
  const { dados, erro, recarregar } = useCarga((s) => listarAlunos({ q: busca, situacao, page: pagina }, s), [busca, situacao, pagina]);
  const { ocupado, exportar } = useExportar();
  const itens = dados?.items ?? [];

  return (
    <Tela larga>
      <Linha>
        <View style={{ flexGrow: 1 }}><Texto variante="titulo">Alunos</Texto></View>
        <Botao rotulo="Exportar CSV" icone="file-download" variante="fantasma" carregando={ocupado} onPress={() => void exportar("alunos", exportarAlunos)} />
        {gere ? <Botao rotulo="Novo aluno" icone="person-add" onPress={novo} /> : null}
      </Linha>
      <Linha>
        <View style={{ flexGrow: 2, flexBasis: 260 }}><Campo rotulo="Buscar por nome" value={q} onChangeText={(v) => { setQ(v); setPagina(1); }} /></View>
        <Escolha rotulo="Situação" valor={sit ?? { id: 0, name: "Todas" }} buscavel={false} buscar={buscaLista(["Todas", ...SITUACOES])} onChange={(o) => { setSit(o); setPagina(1); }} />
      </Linha>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando alunos" />
      {dados && !erro ? (itens.length === 0 ? (
        <Superficie><EstadoVazio titulo={busca || situacao ? "Nenhum aluno encontrado" : "Nenhum aluno cadastrado"} descricao={busca || situacao ? "Mude a busca ou o filtro." : "Cadastre o primeiro aluno para poder matricular."} acao={gere && !busca && !situacao ? { rotulo: "Novo aluno", onPress: novo } : undefined} /></Superficie>
      ) : (
        <>
          <Lista<AlunoResumo> linhas={itens} chave={(a) => a.id!} abrir={(a) => abrir(a.id!)} rotuloLinha={(a) => `Abrir ficha de ${a.nome}`}
            colunas={[
              { titulo: "Nome", flex: 3, celula: (a) => <Texto variante="corpoForte" numberOfLines={1}>{a.nome}</Texto> },
              { titulo: "Nascimento", celula: (a) => <Texto>{isoParaBr(a.dataNascimento)}</Texto> },
              { titulo: "CPF", celula: (a) => <Texto cor="textoSuave">{a.cpfMascarado || "—"}</Texto> },
              { titulo: "Situação", celula: (a) => <Texto cor={a.situacao === "Ativo" ? "texto" : "aviso"}>{a.situacao}</Texto> },
            ]}
            cartao={(a) => <CartaoAluno a={a} />} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 25} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
    </Tela>
  );
}

function CartaoAluno({ a }: { a: AlunoResumo }) {
  const t = useTema();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.md }}>
      <View style={{ flex: 1 }}>
        <Texto variante="corpoForte" numberOfLines={2}>{a.nome}</Texto>
        <Texto cor="textoSuave">{[isoParaBr(a.dataNascimento), a.cpfMascarado].filter(Boolean).join(" · ")}</Texto>
        {a.situacao !== "Ativo" ? <Texto variante="rotulo" cor="aviso">{a.situacao}</Texto> : null}
      </View>
      <Icone name="chevron-right" color={t.textoSuave} />
    </View>
  );
}

function Ficha({ id, voltar, editar }: { id: number; voltar: () => void; editar: () => void }) {
  const { funcoes } = useUsuario();
  const gere = podeGerirSecretaria(funcoes);
  const [cpfVisivel, setCpfVisivel] = useState(false);
  const [matricular, setMatricular] = useState(false);
  const { dados: a, erro, recarregar } = useCarga((s) => obterAluno(id, s), [id]);
  return (
    <Tela>
      <Linha><Botao rotulo="Voltar para a lista" icone="arrow-back" variante="fantasma" onPress={voltar} /></Linha>
      <Estado erro={erro} carregando={a === null} onTentar={recarregar} rotulo="Carregando ficha" />
      {a && !erro ? (
        <>
          <Linha>
            <View style={{ flexGrow: 1 }}>
              <Texto variante="titulo">{a.nome}</Texto>
              <Texto cor="textoSuave">{a.situacao}{idade(a.dataNascimento) != null ? ` · ${idade(a.dataNascimento)} anos` : ""}</Texto>
            </View>
            {gere ? <><Botao rotulo="Matricular" icone="how-to-reg" variante="secundario" onPress={() => setMatricular(true)} /><Botao rotulo="Editar ficha" icone="edit" onPress={editar} /></> : null}
          </Linha>
          <Superficie>
            <View style={{ gap: espaco.lg }}>
              <Texto variante="subtitulo">Dados pessoais</Texto>
              <Linha><Dado rotulo="Nascimento" valor={isoParaBr(a.dataNascimento)} /><Dado rotulo="Naturalidade" valor={a.naturalidade} /></Linha>
              <Linha><Dado rotulo="Pai" valor={a.nomePai} /><Dado rotulo="Mãe" valor={a.nomeMae} /></Linha>
              <Dado rotulo="Endereço" valor={a.endereco} />
              <Linha gap={espaco.sm}>
                <Dado rotulo="CPF" valor={a.cpf ? (cpfVisivel ? mascaraCpf(a.cpf) : cpfOculto(a.cpf)) : null} />
                {a.cpf && gere ? <Botao rotulo={cpfVisivel ? "Ocultar CPF" : "Mostrar CPF"} icone={cpfVisivel ? "visibility-off" : "visibility"} variante="fantasma" onPress={() => setCpfVisivel((v) => !v)} /> : null}
              </Linha>
            </View>
          </Superficie>
          <Superficie>
            <View style={{ gap: espaco.md }}>
              <Texto variante="subtitulo">Responsáveis</Texto>
              {(a.responsaveis ?? []).length === 0 ? <Texto cor="textoSuave">Nenhum responsável cadastrado.</Texto> : (a.responsaveis ?? []).map((r, i) => (
                <Linha key={i}><Dado rotulo={r.tipo === "Financeiro" ? "Responsável financeiro" : "Responsável pedagógico"} valor={r.nome} /><Dado rotulo="CPF" valor={r.cpfMascarado} /><Dado rotulo="Telefone" valor={r.telefone} /></Linha>
              ))}
            </View>
          </Superficie>
          <MatriculasDoAluno alunoId={id} />
          {matricular ? <NovaMatricula alunoInicial={{ id, name: a.nome ?? "" }} onFechar={() => setMatricular(false)} onFeito={() => { setMatricular(false); recarregar(); }} /> : null}
        </>
      ) : null}
    </Tela>
  );
}

function MatriculasDoAluno({ alunoId }: { alunoId: number }) {
  const { anos } = useAnoLetivo();
  const { dados, erro, recarregar } = useCarga(async (s) => {
    const m = (await listarMatriculasDoAluno(alunoId, s)).items ?? [];
    const ids = [...new Set(m.flatMap((x) => (x.enturmacoes ?? []).filter((e) => !e.fim).map((e) => e.turmaId!)))];
    const turmas = new Map((await Promise.all(ids.map((i) => obterTurma(i, s)))).map((t) => [t.id!, t.nomeExibido ?? ""]));
    return m.map((x) => ({ x, turma: turmas.get((x.enturmacoes ?? []).find((e) => !e.fim)?.turmaId ?? -1) }));
  }, [alunoId]);
  return (
    <Superficie>
      <View style={{ gap: espaco.md }}>
        <Texto variante="subtitulo">Matrículas</Texto>
        <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando matrículas" />
        {dados?.length === 0 ? <Texto cor="textoSuave">Sem matrícula em nenhum ano letivo.</Texto> : null}
        {dados?.map(({ x, turma }) => (
          <Linha key={x.id}>
            <Dado rotulo="Ano letivo" valor={String(anos.find((a) => a.id === x.anoLetivoId)?.ano ?? "")} />
            <Dado rotulo="Turma" valor={x.ativa ? turma : "Matrícula cancelada"} />
            {!x.ativa && x.motivoCancelamento ? <Dado rotulo="Motivo" valor={x.motivoCancelamento} /> : null}
          </Linha>
        ))}
      </View>
    </Superficie>
  );
}

const TIPOS = ["Pedagógico", "Financeiro"] as const;
interface RespForm { nome: string; tipo: 0 | 1; cpf: string; telefone: string }

function Formulario({ id, cancelar, salvo }: { id?: number; cancelar: () => void; salvo: (id: number) => void }) {
  const toast = useToast();
  const { dados: orig, erro: erroCarga, recarregar } = useCarga<Aluno | null>((s) => (id ? obterAluno(id, s) : Promise.resolve(null)), [id]);
  if (erroCarga) return <Tela><EstadoErro2 msg={erroCarga} onTentar={recarregar} voltar={cancelar} /></Tela>;
  if (orig === null && id) return <Tela><Estado erro={null} carregando onTentar={recarregar} rotulo="Carregando ficha" /></Tela>;
  return <CorpoForm id={id} orig={orig} cancelar={cancelar} salvo={(i) => { toast(id ? "Ficha atualizada." : "Aluno cadastrado.", "sucesso"); salvo(i); }} />;
}
const EstadoErro2 = ({ msg, onTentar, voltar }: { msg: string; onTentar: () => void; voltar: () => void }) => (
  <><Botao rotulo="Voltar" variante="fantasma" onPress={voltar} /><Estado erro={msg} carregando={false} onTentar={onTentar} rotulo="" /></>
);

function CorpoForm({ id, orig, cancelar, salvo }: { id?: number; orig: Aluno | null; cancelar: () => void; salvo: (id: number) => void }) {
  const [nome, setNome] = useState(orig?.nome ?? "");
  const [nasc, setNasc] = useState(isoParaBr(orig?.dataNascimento));
  const [natural, setNatural] = useState(orig?.naturalidade ?? "");
  const [endereco, setEndereco] = useState(orig?.endereco ?? "");
  const [pai, setPai] = useState(orig?.nomePai ?? "");
  const [mae, setMae] = useState(orig?.nomeMae ?? "");
  const [cpf, setCpf] = useState(orig?.cpf ? mascaraCpf(orig.cpf) : "");
  const [sit, setSit] = useState<SituacaoAluno>(orig?.situacao ?? "Ativo");
  const [motivo, setMotivo] = useState("");
  const [resps, setResps] = useState<RespForm[]>((orig?.responsaveis ?? []).map((r) => ({ nome: r.nome ?? "", tipo: r.tipo === "Financeiro" ? 1 : 0, cpf: "", telefone: r.telefone ?? "" })));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const mudouSit = !!orig && sit !== orig.situacao;
  // Na edição o servidor devolve o CPF dos responsáveis só mascarado: reenviamos quando a pessoa digitar de novo.
  const respsMantidos = !!orig && resps.length === (orig.responsaveis ?? []).length && resps.every((r) => !r.cpf);

  function validar() {
    const e: Record<string, string> = {};
    if (!nome.trim()) e.nome = "Informe o nome do aluno.";
    if (!dataBrParaIso(nasc)) e.dataNascimento = "Informe a data como dd/mm/aaaa.";
    if (cpf && !cpfConfere(cpf)) e.cpf = "Esse CPF não confere. Revise os números.";
    if (mudouSit && !motivo.trim()) e.motivo = "Diga por que a situação mudou.";
    resps.forEach((r, i) => { if (!r.nome.trim()) e[`resp${i}`] = "Informe o nome do responsável."; else if (r.cpf && !cpfConfere(r.cpf)) e[`resp${i}`] = "O CPF do responsável não confere."; });
    setErros(e);
    return Object.keys(e).length === 0;
  }
  async function enviar() {
    setGeral(null);
    if (!validar() || enviando) return;
    const corpo: AlunoRequest = {
      nome: nome.trim(), dataNascimento: dataBrParaIso(nasc)!, naturalidade: natural.trim() || null, endereco: endereco.trim() || null,
      nomePai: pai.trim() || null, nomeMae: mae.trim() || null, cpf: cpf ? soDigitos(cpf) : null, situacao: sit, motivo: mudouSit ? motivo.trim() : null,
      ...(respsMantidos ? {} : { responsaveis: resps.map((r): Responsavel => ({ nome: r.nome.trim(), tipo: r.tipo === 1 ? "Financeiro" : "Pedagogico", cpf: soDigitos(r.cpf), telefone: r.telefone.trim() })) }),
    };
    setEnviando(true);
    try { const a = id ? await atualizarAluno(id, corpo) : await criarAluno(corpo); salvo(a.id!); }
    catch (e) {
      const d = distribuirErro(e, { cpf: /cpf/i, nome: /nome/i, dataNascimento: /nascimento|data/i });
      setErros((x) => ({ ...x, ...d.campos })); setGeral(d.geral);
    } finally { setEnviando(false); }
  }
  const mudarResp = (i: number, p: Partial<RespForm>) => setResps((l) => l.map((r, j) => (j === i ? { ...r, ...p } : r)));

  return (
    <Tela>
      <Texto variante="titulo">{id ? "Editar ficha" : "Novo aluno"}</Texto>
      {geral ? <Estado erro={geral} carregando={false} onTentar={() => void enviar()} rotulo="" /> : null}
      <Superficie>
        <View style={{ gap: espaco.lg }}>
          <Campo rotulo="Nome completo" obrigatorio value={nome} onChangeText={setNome} erro={erros.nome} editable={!enviando} autoComplete="name" />
          <Linha>
            <View style={{ flexGrow: 1, flexBasis: 180 }}><Campo rotulo="Data de nascimento" obrigatorio placeholder="dd/mm/aaaa" keyboardType="number-pad" value={nasc} onChangeText={(v) => setNasc(mascaraData(v))} erro={erros.dataNascimento} editable={!enviando} /></View>
            <View style={{ flexGrow: 1, flexBasis: 180 }}><Campo rotulo="Naturalidade" value={natural} onChangeText={setNatural} erro={erros.naturalidade} editable={!enviando} /></View>
          </Linha>
          <Campo rotulo="Endereço" value={endereco} onChangeText={setEndereco} erro={erros.endereco} editable={!enviando} autoComplete="street-address" />
          <Linha>
            <View style={{ flexGrow: 1, flexBasis: 220 }}><Campo rotulo="Nome do pai" value={pai} onChangeText={setPai} erro={erros.nomePai} editable={!enviando} /></View>
            <View style={{ flexGrow: 1, flexBasis: 220 }}><Campo rotulo="Nome da mãe" value={mae} onChangeText={setMae} erro={erros.nomeMae} editable={!enviando} /></View>
          </Linha>
          <Linha>
            <View style={{ flexGrow: 1, flexBasis: 180 }}><Campo rotulo="CPF" ajuda="Opcional." keyboardType="number-pad" value={cpf} onChangeText={(v) => setCpf(mascaraCpf(v))} erro={erros.cpf} editable={!enviando} /></View>
            <Escolha rotulo="Situação" valor={{ id: SITUACOES.indexOf(sit), name: sit }} buscavel={false} buscar={buscaLista(SITUACOES)} onChange={(o) => setSit(SITUACOES[Number(o.id)]!)} />
          </Linha>
          {mudouSit ? <Campo rotulo="Motivo da mudança de situação" obrigatorio value={motivo} onChangeText={setMotivo} erro={erros.motivo} editable={!enviando} ajuda="Fica registrado na auditoria." /> : null}
        </View>
      </Superficie>
      <Superficie>
        <View style={{ gap: espaco.lg }}>
          <Texto variante="subtitulo">Responsáveis</Texto>
          {orig && respsMantidos && resps.length > 0 ? <Texto variante="legenda" cor="textoSuave">Os responsáveis só são reenviados se você alterar a lista. O CPF deles aparece mascarado por segurança.</Texto> : null}
          {resps.map((r, i) => (
            <View key={i} style={{ gap: espaco.md, paddingBottom: espaco.md }}>
              <Campo rotulo={`Responsável ${i + 1}: nome`} value={r.nome} onChangeText={(v) => mudarResp(i, { nome: v })} erro={erros[`resp${i}`]} editable={!enviando} />
              <Linha>
                <Escolha rotulo="Tipo" valor={{ id: r.tipo, name: TIPOS[r.tipo] }} buscavel={false} buscar={buscaLista(TIPOS)} onChange={(o) => mudarResp(i, { tipo: Number(o.id) as 0 | 1 })} />
                <View style={{ flexGrow: 1, flexBasis: 160 }}><Campo rotulo="CPF" keyboardType="number-pad" value={r.cpf} onChangeText={(v) => mudarResp(i, { cpf: mascaraCpf(v) })} editable={!enviando} /></View>
                <View style={{ flexGrow: 1, flexBasis: 160 }}><Campo rotulo="Telefone" keyboardType="phone-pad" value={r.telefone} onChangeText={(v) => mudarResp(i, { telefone: v })} editable={!enviando} /></View>
              </Linha>
              <Botao rotulo="Remover responsável" variante="fantasma" descricao={`Remover responsável ${i + 1}`} onPress={() => setResps((l) => l.filter((_, j) => j !== i))} />
            </View>
          ))}
          <Botao rotulo="Adicionar responsável" variante="secundario" onPress={() => setResps((l) => [...l, { nome: "", tipo: 0, cpf: "", telefone: "" }])} />
        </View>
      </Superficie>
      <Linha><Botao rotulo={id ? "Salvar alterações" : "Cadastrar aluno"} carregando={enviando} onPress={() => void enviar()} /><Botao rotulo="Cancelar" variante="fantasma" desabilitado={enviando} onPress={cancelar} /></Linha>
    </Tela>
  );
}
