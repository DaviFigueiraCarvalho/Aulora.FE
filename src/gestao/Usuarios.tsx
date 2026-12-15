import { useEffect, useState } from "react";
import { View } from "react-native";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { atualizarUsuario, criarUsuario, desativarUsuario, listarUsuarios, obterUsuario, reativarUsuario, type FuncaoEscopo, type Usuario } from "@/api/gestao";
import { listarDisciplinas } from "@/api/pendente/turmaDisciplinas";
import { listarSegmentos, listarSeries } from "@/api/secretaria";
import { useUsuario } from "@/auth/sessao";
import { Escolha, Estado, Linha, Lista, Paginador, buscaTurmas, useCarga, useDebounce, type Opcao } from "@/secretaria/comum";
import { SENHA_MINIMA } from "@/seguranca/regras";

/** Limite do formulário, para a lista de funções não crescer sem fim. */
const MAX_FUNCOES = 10;
import { useTelaSensivel } from "@/seguranca/tela";
import { Redefinir } from "@/shell/Usuarios";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, ConfirmDialog, Dialogo, EstadoVazio, Tela, Texto, useToast } from "@/ui";
import { ROTULO_FUNCAO, escopoDaFuncao, funcoesCriaveis, motivoValido, podeGerirUsuario, validarUsuario, type EscopoProfessor, type FuncaoNome } from "./regras";

const dia = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("pt-BR") : "");
const nomes = new Map<number, string>();
/** Quem desativou: o servidor só devolve o id; o nome é buscado uma vez e lembrado. */
function NomeDe({ id }: { id?: number | null }) {
  const [n, setN] = useState(id ? nomes.get(id) : undefined);
  useEffect(() => {
    if (!id || nomes.has(id)) return;
    const ac = new AbortController();
    obterUsuario(id, ac.signal).then((u) => { nomes.set(id, u.nome ?? ""); setN(u.nome ?? ""); }).catch(() => undefined);
    return () => ac.abort();
  }, [id]);
  return <>{n || "outra pessoa da direção"}</>;
}

const ESCOPOS_PROF: { id: EscopoProfessor; name: string }[] = [{ id: "Turma", name: "Uma turma" }, { id: "Serie", name: "Uma série" }, { id: "Disciplina", name: "Uma disciplina" }];
interface FuncaoForm { funcao: FuncaoNome; prof: EscopoProfessor; alvo: Opcao }
const buscaSerie = async (page: number, q: string) => ((await listarSeries(q, page)).items ?? []).map((s) => ({ id: s.id!, name: s.nome ?? "" }));
const buscaSegmento = async (page: number, q: string) => ((await listarSegmentos(q, page)).items ?? []).map((s) => ({ id: s.id!, name: s.nome ?? "" }));
const buscaDisc = async (page: number, q: string) => ((await listarDisciplinas(q, page)).items ?? []).map((d) => ({ id: d.id!, name: d.nome ?? "" }));

function deUsuario(u: Usuario): FuncaoForm[] {
  return (u.funcoes ?? []).map((f) => ({
    funcao: f.funcao as FuncaoNome,
    prof: (f.escopo === "Serie" || f.escopo === "Disciplina" ? f.escopo : "Turma"),
    alvo: f.escopoId ? { id: f.escopoId, name: `${f.escopo} nº ${f.escopoId} (atual)` } : null,
  }));
}

function FuncaoLinha({ l, criaveis, erro, onChange, onRemover }: { l: FuncaoForm; criaveis: FuncaoNome[]; erro?: string; onChange: (l: FuncaoForm) => void; onRemover?: () => void }) {
  const buscaAlvo = l.funcao === "Professor" ? (l.prof === "Turma" ? buscaTurmas() : l.prof === "Serie" ? buscaSerie : buscaDisc) : buscaSegmento;
  return (
    <View style={{ gap: espaco.sm }}>
      <Linha>
        <Escolha rotulo="Função" obrigatorio buscavel={false} valor={{ id: l.funcao, name: ROTULO_FUNCAO[l.funcao] ?? l.funcao }}
          buscar={async (p) => (p > 1 ? [] : criaveis.map((f) => ({ id: f, name: ROTULO_FUNCAO[f] ?? f })))}
          onChange={(o) => onChange({ ...l, funcao: o.id as FuncaoNome, alvo: null })} />
        {onRemover ? <Botao rotulo="Remover função" variante="fantasma" onPress={onRemover} /> : null}
      </Linha>
      {l.funcao === "Professor" ? (
        <Linha><Escolha rotulo="Vale para" buscavel={false} valor={{ id: l.prof, name: ESCOPOS_PROF.find((x) => x.id === l.prof)!.name }} buscar={async (p) => (p > 1 ? [] : ESCOPOS_PROF)} onChange={(o) => onChange({ ...l, prof: o.id as EscopoProfessor, alvo: null })} /></Linha>
      ) : null}
      {l.funcao !== "Secretaria" ? (
        <Linha><Escolha key={`${l.funcao}${l.prof}`} rotulo={l.funcao === "Coordenador" ? "Segmento" : l.prof === "Turma" ? "Turma" : l.prof === "Serie" ? "Série" : "Disciplina"} obrigatorio valor={l.alvo} buscar={buscaAlvo} onChange={(o) => onChange({ ...l, alvo: o })} /></Linha>
      ) : <Texto variante="legenda" cor="textoSuave">A secretaria atua na escola inteira.</Texto>}
      {erro ? <Texto cor="erro">{erro}</Texto> : null}
    </View>
  );
}

function Formulario({ usuario, onFechar, onFeito }: { usuario: Usuario | null; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const { funcoes: minhas } = useUsuario();
  const criaveis = funcoesCriaveis(minhas);
  const novo = !usuario;
  const [nome, setNome] = useState(usuario?.nome ?? "");
  const [username, setUsername] = useState("");
  const [senha, setSenha] = useState("");
  const [email, setEmail] = useState(usuario?.email ?? "");
  const [linhas, setLinhas] = useState<FuncaoForm[]>(usuario ? deUsuario(usuario) : [{ funcao: criaveis[0] ?? "Secretaria", prof: "Turma", alvo: null }]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    const e: Record<string, string> = {};
    Object.assign(e, validarUsuario({ nome, username, senha, senhaMinima: SENHA_MINIMA, email, escopoId: 1, funcao: "Secretaria" }, novo));
    linhas.forEach((l, i) => { if (l.funcao !== "Secretaria" && !l.alvo) e[`f${i}`] = l.funcao === "Coordenador" ? "Escolha o segmento." : "Escolha a turma, série ou disciplina."; });
    if (linhas.length === 0) e.funcoes = "Dê ao menos uma função.";
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    const fs: FuncaoEscopo[] = linhas.map((l) => ({ funcao: l.funcao, escopo: escopoDaFuncao(l.funcao, l.prof), escopoId: l.funcao === "Secretaria" ? null : Number(l.alvo!.id) }));
    setEnviando(true);
    try {
      if (usuario) await atualizarUsuario(usuario.id!, { nome: nome.trim(), email: email.trim() || null, funcoes: fs });
      else await criarUsuario({ username: username.trim(), nome: nome.trim(), password: senha, email: email.trim() || null, funcoes: fs });
      setSenha("");
      toast(novo ? "Usuário criado. Entregue a senha provisória; a pessoa troca no primeiro acesso." : "Usuário atualizado.", "sucesso");
      onFeito();
    } catch (x) {
      setSenha("");
      if (x instanceof ErroApi && x.campos) setErros(Object.fromEntries(Object.entries(x.campos).map(([k, v]) => [k.charAt(0).toLowerCase() + k.slice(1), v.join(" ")])));
      setGeral(mensagemDeErro(x));
    } finally { setEnviando(false); }
  }

  return (
    <Dialogo aberto titulo={novo ? "Novo usuário" : `Editar ${usuario?.nome}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo={novo ? "Criar usuário" : "Salvar"} carregando={enviando} onPress={() => void salvar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <Texto cor="erro" accessibilityLiveRegion="polite">{geral}</Texto> : null}
        <Campo rotulo="Nome" obrigatorio value={nome} onChangeText={setNome} erro={erros.nome} editable={!enviando} autoComplete="name" />
        {novo ? <Campo rotulo="Usuário de acesso" obrigatorio value={username} onChangeText={setUsername} erro={erros.username} autoCapitalize="none" autoCorrect={false} editable={!enviando} /> : <Texto cor="textoSuave">Usuário de acesso: {usuario?.username}</Texto>}
        <Campo rotulo="E-mail" ajuda="Opcional por enquanto." value={email} onChangeText={setEmail} erro={erros.email} autoCapitalize="none" keyboardType="email-address" editable={!enviando} />
        {novo ? <Campo rotulo="Senha provisória" obrigatorio ajuda={`Pelo menos ${SENHA_MINIMA} caracteres. A pessoa troca no primeiro acesso; ela não será mostrada de novo.`} value={senha} onChangeText={setSenha} erro={erros.password} secureTextEntry autoCapitalize="none" autoComplete="off" editable={!enviando} /> : null}
        <Texto variante="rotulo">Funções</Texto>
        {linhas.map((l, i) => (
          <FuncaoLinha key={i} l={l} criaveis={criaveis} erro={erros[`f${i}`]} onChange={(n) => setLinhas(linhas.map((x, j) => (j === i ? n : x)))} onRemover={linhas.length > 1 ? () => setLinhas(linhas.filter((_, j) => j !== i)) : undefined} />
        ))}
        {erros.funcoes ? <Texto cor="erro">{erros.funcoes}</Texto> : null}
        <Linha><Botao rotulo="Adicionar outra função" icone="add" variante="secundario" desabilitado={linhas.length >= MAX_FUNCOES} onPress={() => setLinhas([...linhas, { funcao: criaveis[0] ?? "Secretaria", prof: "Turma", alvo: null }])} /></Linha>
        <Texto variante="legenda" cor="textoSuave">Você só dá funções das camadas abaixo da sua. A mesma pessoa pode ter mais de uma função.</Texto>
      </View>
    </Dialogo>
  );
}

function Desativar({ usuario, onFechar, onFeito }: { usuario: Usuario; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    setEnviando(true); setErro(null);
    try { await desativarUsuario(usuario.id!, motivo.trim()); toast("Usuário desativado. O histórico dele foi mantido.", "sucesso"); onFeito(); }
    catch (e) { setErro(mensagemDeErro(e)); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={`Desativar ${usuario.nome}`} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Desativar" variante="destrutivo" carregando={enviando} desabilitado={!motivoValido(motivo)} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto>A pessoa deixa de entrar e as sessões abertas são encerradas. Nada do que ela lançou é apagado, e você pode reativar depois.</Texto>
        <Campo rotulo="Motivo" obrigatorio ajuda="Fica registrado com seu nome e a data." value={motivo} onChangeText={setMotivo} editable={!enviando} />
        {erro ? <Texto cor="erro" accessibilityLiveRegion="polite">{erro}</Texto> : null}
      </View>
    </Dialogo>
  );
}

type Aba = "ativos" | "desativados";
/** Direção/TI: usuários da escola. Não existe excluir: só desativar (com motivo) e reativar. */
export function Usuarios() {
  useTelaSensivel();
  const toast = useToast();
  const { funcoes } = useUsuario();
  const [aba, setAba] = useState<Aba>("ativos");
  const [q, setQ] = useState("");
  const busca = useDebounce(q.trim());
  const [pagina, setPagina] = useState(1);
  const [form, setForm] = useState<{ u: Usuario | null } | null>(null);
  const [desativando, setDesativando] = useState<Usuario | null>(null);
  const [redefinindo, setRedefinindo] = useState<Usuario | null>(null);
  const [reativando, setReativando] = useState<Usuario | null>(null);
  const { dados, erro, recarregar } = useCarga((s) => listarUsuarios({ q: busca, ativo: aba === "ativos", page: pagina }, s), [busca, aba, pagina]);
  const itens = dados?.items ?? [];
  const podeCriar = funcoesCriaveis(funcoes).length > 0;
  const gere = (u: Usuario) => podeGerirUsuario(funcoes, u);

  async function reativar(u: Usuario) {
    try { await reativarUsuario(u.id!); toast("Usuário reativado.", "sucesso"); recarregar(); }
    catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setReativando(null); }
  }
  const acoes = (u: Usuario) => gere(u) ? (
    <Linha gap={espaco.sm}>
      {u.isActive ? (<>
        <Botao rotulo="Editar" icone="edit" variante="secundario" descricao={`Editar ${u.nome}`} onPress={() => setForm({ u })} />
        <Botao rotulo="Redefinir senha" icone="lock-reset" variante="fantasma" descricao={`Redefinir senha de ${u.nome}`} onPress={() => setRedefinindo(u)} />
        <Botao rotulo="Desativar" icone="block" variante="fantasma" descricao={`Desativar ${u.nome}`} onPress={() => setDesativando(u)} />
      </>) : <Botao rotulo="Reativar" icone="restore" variante="secundario" descricao={`Reativar ${u.nome}`} onPress={() => setReativando(u)} />}
    </Linha>
  ) : <Texto variante="legenda" cor="textoSuave">Só a camada acima gerencia</Texto>;
  const funcoesTxt = (u: Usuario) => (u.funcoes ?? []).map((f) => ROTULO_FUNCAO[f.funcao ?? ""] ?? f.funcao).join(", ");
  const situacao = (u: Usuario) => (u.isActive ? funcoesTxt(u) : <>Desativado em {dia(u.desativadoEmUtc)} por <NomeDe id={u.desativadoPorId} />{u.motivoDesativacao ? ` — ${u.motivoDesativacao}` : ""}</>);

  return (
    <Tela larga>
      <Linha><View style={{ flexGrow: 1 }}><Texto variante="titulo">Usuários</Texto></View>{podeCriar ? <Botao rotulo="Novo usuário" icone="person-add" onPress={() => setForm({ u: null })} /> : null}</Linha>
      <Linha>
        <Botao rotulo="Ativos" variante={aba === "ativos" ? "secundario" : "fantasma"} onPress={() => { setAba("ativos"); setPagina(1); }} />
        <Botao rotulo="Desativados" variante={aba === "desativados" ? "secundario" : "fantasma"} onPress={() => { setAba("desativados"); setPagina(1); }} />
        <View style={{ flexGrow: 1, flexBasis: 240 }}><Campo rotulo="Buscar por nome ou usuário" value={q} onChangeText={(v) => { setQ(v); setPagina(1); }} autoCapitalize="none" /></View>
      </Linha>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando usuários" />
      {dados && !erro ? (itens.length === 0 ? <EstadoVazio titulo={aba === "ativos" ? "Nenhum usuário ativo encontrado" : "Nenhum usuário desativado"} descricao={busca ? "Tente outro nome." : undefined} /> : (
        <>
          <Lista linhas={itens} chave={(u) => u.id!} rotuloLinha={(u) => u.nome ?? ""}
            colunas={[
              { titulo: "Nome", flex: 2, celula: (u) => <><Texto variante="corpoForte">{u.nome}</Texto><Texto variante="legenda" cor="textoSuave">{u.username}</Texto></> },
              { titulo: aba === "ativos" ? "Funções" : "Desativação", flex: 2, celula: (u) => <Texto cor="textoSuave">{situacao(u)}</Texto> },
              { titulo: "", flex: 5, alinharDireita: true, celula: acoes },
            ]}
            cartao={(u) => (<><Texto variante="corpoForte">{u.nome}</Texto><Texto variante="legenda" cor="textoSuave">{u.username}</Texto><Texto cor="textoSuave">{situacao(u)}</Texto>{acoes(u)}</>)} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 20} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
      {form ? <Formulario key={form.u?.id ?? "novo"} usuario={form.u} onFechar={() => setForm(null)} onFeito={() => { setForm(null); recarregar(); }} /> : null}
      {desativando ? <Desativar key={desativando.id} usuario={desativando} onFechar={() => setDesativando(null)} onFeito={() => { setDesativando(null); recarregar(); }} /> : null}
      {redefinindo ? <Redefinir key={redefinindo.id} usuario={redefinindo} onFechar={() => setRedefinindo(null)} /> : null}
      <ConfirmDialog aberto={!!reativando} titulo="Reativar usuário" mensagem={`${reativando?.nome} volta a poder entrar com as funções que tinha.`} rotuloConfirmar="Reativar" variante="primario" onConfirmar={() => reativando && void reativar(reativando)} onCancelar={() => setReativando(null)} />
    </Tela>
  );
}
