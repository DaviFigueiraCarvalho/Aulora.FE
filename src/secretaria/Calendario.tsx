import { useState } from "react";
import { View } from "react-native";
import { adicionarPeriodo, atualizarPeriodo, atualizarRegra, criarEsquema, listarEsquemas, listarSegmentos, obterEsquema, type Esquema, type Periodo, type PeriodoRequest, type RegraMedia, type RegraRecuperacao } from "@/api/secretaria";
import { useUsuario } from "@/auth/sessao";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, ConfirmDialog, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto, useToast, type SmartSelectOption } from "@/ui";
import { Dado, Escolha, Estado, Linha, Lista, SeletorAno, buscaLista, buscaSeries, useAnoLetivo, useCarga } from "./comum";
import { ROTULO_RECUPERACAO, ROTULO_REGRA, dataBrParaIso, distribuirErro, efeitoDoEsquema, isoParaBr, mascaraData, numeroBr, podeGerirSecretaria, validarPeriodos } from "./regras";

const REGRAS = Object.keys(ROTULO_REGRA) as RegraMedia[];
const RECUPS = Object.keys(ROTULO_RECUPERACAO) as RegraRecuperacao[];
const AVISO_EMITIDOS = "Mudar o esquema não altera boletins, atas e outros documentos já emitidos. Só vale para o que for emitido depois.";
const ESCOPOS = ["Toda a escola", "Um segmento", "Uma série"] as const;
const escopoDe = (e: Esquema) => (e.serieId ? "Série" : e.segmentoId ? "Segmento" : "Toda a escola");
const num = (n?: number) => (n == null ? "" : String(n).replace(".", ","));

export function Calendario() {
  const [modo, setModo] = useState<{ t: "lista" } | { t: "novo" } | { t: "ver"; id: number }>({ t: "lista" });
  const anos = useAnoLetivo();
  if (modo.t === "novo" && anos.ano) return <NovoEsquema anoId={anos.ano.id!} ano={anos.ano.ano!} voltar={() => setModo({ t: "lista" })} salvo={(id) => setModo({ t: "ver", id })} />;
  if (modo.t === "ver") return <DetalheEsquema id={modo.id} voltar={() => setModo({ t: "lista" })} />;
  return <ListaEsquemas anos={anos} abrir={(id) => setModo({ t: "ver", id })} novo={() => setModo({ t: "novo" })} />;
}

function ListaEsquemas({ anos, abrir, novo }: { anos: ReturnType<typeof useAnoLetivo>; abrir: (id: number) => void; novo: () => void }) {
  const gere = podeGerirSecretaria(useUsuario().funcoes);
  const anoId = anos.ano?.id;
  const { dados, erro, recarregar } = useCarga((s) => (anoId ? listarEsquemas(anoId, s) : Promise.resolve(null)), [anoId]);
  const itens = dados?.items ?? [];
  return (
    <Tela larga>
      <Linha><View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 240 }}><Texto variante="titulo">Calendário</Texto><Texto cor="textoSuave">Períodos de cada ano e a regra de média por série ou segmento.</Texto></View>{gere && anoId ? <Botao rotulo="Novo esquema" icone="add" onPress={novo} /> : null}</Linha>
      <Estado erro={anos.erro} carregando={anos.carregando} onTentar={anos.recarregar} rotulo="Carregando anos letivos" />
      {!anos.carregando && !anos.erro && !anos.ano ? <Superficie><EstadoVazio titulo="Nenhum ano letivo cadastrado" descricao="Cadastre o ano letivo antes de definir os períodos." /></Superficie> : null}
      {anos.ano ? <Linha><SeletorAno ano={anos.ano} anos={anos.anos} onChange={anos.escolher} /></Linha> : null}
      {anoId ? <Estado erro={erro} carregando={dados === null && !erro} onTentar={recarregar} rotulo="Carregando esquemas" /> : null}
      {dados && !erro ? (itens.length === 0 ? (
        <Superficie><EstadoVazio titulo={`Nenhum esquema em ${anos.ano?.ano}`} descricao="Sem esquema, não há períodos para lançar notas." acao={gere ? { rotulo: "Novo esquema", onPress: novo } : undefined} /></Superficie>
      ) : (
        <Lista<Esquema> linhas={itens} chave={(e) => e.id!} abrir={(e) => abrir(e.id!)} rotuloLinha={(e) => `Abrir esquema ${e.nome}`}
          colunas={[
            { titulo: "Esquema", flex: 3, celula: (e) => <Texto variante="corpoForte" numberOfLines={1}>{e.nome}</Texto> },
            { titulo: "Vale para", celula: (e) => <Texto>{escopoDe(e)}</Texto> },
            { titulo: "Períodos", celula: (e) => <Texto>{e.periodos?.length ?? 0}</Texto> },
            { titulo: "Regra", flex: 2, celula: (e) => <Texto>{ROTULO_REGRA[e.regra!]}</Texto> },
          ]}
          cartao={(e) => (<><Texto variante="corpoForte">{e.nome}</Texto><Texto cor="textoSuave">{escopoDe(e)} · {e.periodos?.length ?? 0} {(e.periodos?.length ?? 0) === 1 ? "período" : "períodos"} · {ROTULO_REGRA[e.regra!]}</Texto></>)} />
      )) : null}
    </Tela>
  );
}

interface LinhaPer { nome: string; inicio: string; fim: string; peso: string }
const paraRequest = (l: LinhaPer): PeriodoRequest => ({ nome: l.nome, inicio: dataBrParaIso(l.inicio) ?? "", fim: dataBrParaIso(l.fim) ?? "", peso: numeroBr(l.peso) ?? 0 });
const linhaDe = (p: Periodo): LinhaPer => ({ nome: p.nome ?? "", inicio: isoParaBr(p.inicio), fim: isoParaBr(p.fim), peso: num(p.peso) });

function CamposPeriodo({ l, onChange, erro, desabilitado }: { l: LinhaPer; onChange: (p: Partial<LinhaPer>) => void; erro?: string; desabilitado?: boolean }) {
  return (
    <View style={{ gap: espaco.sm }}>
      <Linha>
        <View style={{ flexGrow: 2, flexBasis: 160 }}><Campo rotulo="Nome do período" value={l.nome} onChangeText={(v) => onChange({ nome: v })} editable={!desabilitado} /></View>
        <View style={{ flexGrow: 1, flexBasis: 120 }}><Campo rotulo="Início" placeholder="dd/mm/aaaa" keyboardType="number-pad" value={l.inicio} onChangeText={(v) => onChange({ inicio: mascaraData(v) })} editable={!desabilitado} /></View>
        <View style={{ flexGrow: 1, flexBasis: 120 }}><Campo rotulo="Fim" placeholder="dd/mm/aaaa" keyboardType="number-pad" value={l.fim} onChangeText={(v) => onChange({ fim: mascaraData(v) })} editable={!desabilitado} /></View>
        <View style={{ flexGrow: 1, flexBasis: 80 }}><Campo rotulo="Peso" keyboardType="decimal-pad" value={l.peso} onChangeText={(v) => onChange({ peso: v })} editable={!desabilitado} /></View>
      </Linha>
      {erro ? <Texto variante="legenda" cor="erro" accessibilityRole="alert">{erro}</Texto> : null}
    </View>
  );
}

function NovoEsquema({ anoId, ano, voltar, salvo }: { anoId: number; ano: number; voltar: () => void; salvo: (id: number) => void }) {
  const toast = useToast();
  const [nome, setNome] = useState("");
  const [escopo, setEscopo] = useState(0);
  const [alvo, setAlvo] = useState<SmartSelectOption | null>(null);
  const [regra, setRegra] = useState<RegraMedia>("Aritmetica");
  const [recup, setRecup] = useState<RegraRecuperacao>("Nenhuma");
  const [nota, setNota] = useState("");
  const [freq, setFreq] = useState("");
  const [pers, setPers] = useState<LinhaPer[]>([{ nome: "", inicio: "", fim: "", peso: "1" }]);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const reqs = pers.map(paraRequest);
  const errosPer = validarPeriodos(reqs);
  const notaN = nota.trim() ? numeroBr(nota) : null, freqN = freq.trim() ? numeroBr(freq) : null;
  const efeito = efeitoDoEsquema({ periodos: reqs, regra, recuperacao: recup, notaMinima: notaN, frequenciaMinima: freqN });

  async function enviar() {
    const e: Record<string, string> = {};
    if (!nome.trim()) e.nome = "Dê um nome ao esquema, por exemplo “Fundamental II — bimestres”.";
    if (escopo > 0 && !alvo) e.alvo = escopo === 1 ? "Escolha o segmento." : "Escolha a série.";
    if (nota.trim() && (notaN == null || notaN < 0)) e.notaMinima = "Use um número como 6 ou 6,5.";
    if (freq.trim() && (freqN == null || freqN < 0 || freqN > 100)) e.frequenciaMinima = "Use um percentual de 0 a 100.";
    if (pers.length === 0) e.periodos = "Inclua ao menos um período.";
    if (Object.keys(errosPer).length) e.periodos = "Corrija os períodos marcados.";
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    setEnviando(true);
    try {
      const r = await criarEsquema({ nome: nome.trim(), anoLetivoId: anoId, regra, recuperacao: recup, notaMinima: notaN, frequenciaMinima: freqN,
        segmentoId: escopo === 1 ? Number(alvo!.id) : null, serieId: escopo === 2 ? Number(alvo!.id) : null, periodos: reqs });
      toast("Esquema criado.", "sucesso"); salvo(r.id!);
    } catch (x) { const d = distribuirErro(x, { nome: /nome/i, periodos: /per[íi]odo|data/i, notaMinima: /nota/i, frequenciaMinima: /frequ/i }); setErros(d.campos); setGeral(d.geral); } finally { setEnviando(false); }
  }
  const mudar = (i: number, p: Partial<LinhaPer>) => setPers((l) => l.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <Tela>
      <Linha><Botao rotulo="Voltar" icone="arrow-back" variante="fantasma" onPress={voltar} /></Linha>
      <Texto variante="titulo">Novo esquema — {ano}</Texto>
      {geral ? <EstadoErro titulo="Não foi possível salvar" mensagem={geral} /> : null}
      <Superficie><View style={{ gap: espaco.lg }}>
        <Campo rotulo="Nome do esquema" obrigatorio value={nome} onChangeText={setNome} erro={erros.nome} editable={!enviando} />
        <Linha>
          <Escolha rotulo="Vale para" valor={{ id: escopo, name: ESCOPOS[escopo]! }} buscavel={false} buscar={buscaLista(ESCOPOS)} onChange={(o) => { setEscopo(Number(o.id)); setAlvo(null); }} />
          {escopo > 0 ? <Escolha key={escopo} rotulo={escopo === 1 ? "Segmento" : "Série"} obrigatorio valor={alvo} onChange={setAlvo}
            buscar={escopo === 1 ? async (p, q) => ((await listarSegmentos(q, p)).items ?? []).map((s) => ({ id: s.id!, name: s.nome ?? "" })) : buscaSeries} /> : null}
        </Linha>
        {erros.alvo ? <Texto variante="legenda" cor="erro">{erros.alvo}</Texto> : null}
        <Linha>
          <Escolha rotulo="Regra de média" valor={{ id: REGRAS.indexOf(regra), name: ROTULO_REGRA[regra] }} buscavel={false} buscar={buscaLista(REGRAS.map((r) => ROTULO_REGRA[r]))} onChange={(o) => setRegra(REGRAS[Number(o.id)]!)} />
          <Escolha rotulo="Recuperação" valor={{ id: RECUPS.indexOf(recup), name: ROTULO_RECUPERACAO[recup] }} buscavel={false} buscar={buscaLista(RECUPS.map((r) => ROTULO_RECUPERACAO[r]))} onChange={(o) => setRecup(RECUPS[Number(o.id)]!)} />
        </Linha>
        <Linha>
          <View style={{ flexGrow: 1, flexBasis: 160 }}><Campo rotulo="Média mínima" ajuda="Vazio = padrão da escola." keyboardType="decimal-pad" value={nota} onChangeText={setNota} erro={erros.notaMinima} editable={!enviando} /></View>
          <View style={{ flexGrow: 1, flexBasis: 160 }}><Campo rotulo="Frequência mínima (%)" ajuda="Vazio = padrão da escola." keyboardType="decimal-pad" value={freq} onChangeText={setFreq} erro={erros.frequenciaMinima} editable={!enviando} /></View>
        </Linha>
      </View></Superficie>
      <Superficie><View style={{ gap: espaco.lg }}>
        <Texto variante="subtitulo">Períodos</Texto>
        {erros.periodos ? <Texto variante="legenda" cor="erro" accessibilityRole="alert">{erros.periodos}</Texto> : null}
        {pers.map((l, i) => (
          <View key={i} style={{ gap: espaco.sm }}>
            <CamposPeriodo l={l} onChange={(p) => mudar(i, p)} erro={erros.periodos ? errosPer[i] : undefined} desabilitado={enviando} />
            {pers.length > 1 ? <Botao rotulo="Remover período" icone="delete-outline" variante="fantasma" descricao={`Remover período ${i + 1}`} onPress={() => setPers((x) => x.filter((_, j) => j !== i))} /> : null}
          </View>
        ))}
        <Botao rotulo="Adicionar período" icone="add" variante="secundario" onPress={() => setPers((x) => [...x, { nome: "", inicio: "", fim: "", peso: "1" }])} />
      </View></Superficie>
      <Superficie tom="suave"><View style={{ gap: espaco.xs }}><Texto variante="rotulo">O que vai valer</Texto><Texto>{efeito}</Texto><Texto variante="legenda" cor="textoSuave">{AVISO_EMITIDOS}</Texto></View></Superficie>
      <Linha><Botao rotulo="Criar esquema" carregando={enviando} onPress={() => void enviar()} /><Botao rotulo="Cancelar" variante="fantasma" desabilitado={enviando} onPress={voltar} /></Linha>
    </Tela>
  );
}

function DetalheEsquema({ id, voltar }: { id: number; voltar: () => void }) {
  const gere = podeGerirSecretaria(useUsuario().funcoes);
  const { dados: e, erro, recarregar } = useCarga((s) => obterEsquema(id, s), [id]);
  const [regra, setRegra] = useState(false);
  const [per, setPer] = useState<{ p?: Periodo } | null>(null);
  const periodos = e?.periodos ?? [];
  return (
    <Tela larga>
      <Linha><Botao rotulo="Voltar para o calendário" icone="arrow-back" variante="fantasma" onPress={voltar} /></Linha>
      <Estado erro={erro} carregando={e === null} onTentar={recarregar} rotulo="Carregando esquema" />
      {e && !erro ? (
        <>
          <Linha>
            <View style={{ flexGrow: 1 }}><Texto variante="titulo">{e.nome}</Texto><Texto cor="textoSuave">Vale para: {escopoDe(e).toLowerCase()}</Texto></View>
            {gere ? <Botao rotulo="Editar regra" icone="edit" variante="secundario" onPress={() => setRegra(true)} /> : null}
          </Linha>
          <Superficie><Linha>
            <Dado rotulo="Regra de média" valor={ROTULO_REGRA[e.regra!]} /><Dado rotulo="Recuperação" valor={ROTULO_RECUPERACAO[e.recuperacao!]} />
            <Dado rotulo="Média mínima" valor={num(e.notaMinima)} /><Dado rotulo="Frequência mínima" valor={`${num(e.frequenciaMinima)}%`} />
          </Linha></Superficie>
          <Linha><View style={{ flexGrow: 1 }}><Texto variante="subtitulo">Períodos</Texto></View>{gere ? <Botao rotulo="Adicionar período" icone="add" variante="secundario" onPress={() => setPer({})} /> : null}</Linha>
          {periodos.length === 0 ? <Superficie><EstadoVazio titulo="Nenhum período" descricao="Inclua os períodos para poder lançar notas." /></Superficie> : (
            <Lista<Periodo> linhas={periodos} chave={(p) => p.id!} rotuloLinha={(p) => p.nome ?? ""}
              colunas={[
                { titulo: "Período", flex: 2, celula: (p) => <Texto variante="corpoForte">{p.nome}</Texto> },
                { titulo: "Início", celula: (p) => <Texto>{isoParaBr(p.inicio)}</Texto> },
                { titulo: "Fim", celula: (p) => <Texto>{isoParaBr(p.fim)}</Texto> },
                { titulo: "Peso", celula: (p) => <Texto>{num(p.peso)}</Texto> },
                { titulo: "Situação", celula: (p) => <Texto>{p.situacao === "Fechado" ? "Fechado" : "Aberto"}</Texto> },
                { titulo: "", alinharDireita: true, celula: (p) => (gere && p.situacao !== "Fechado" ? <Botao rotulo="Editar" icone="edit" variante="secundario" descricao={`Editar ${p.nome}`} onPress={() => setPer({ p })} /> : null) },
              ]}
              cartao={(p) => (<><Texto variante="corpoForte">{p.nome}</Texto><Texto cor="textoSuave">{isoParaBr(p.inicio)} a {isoParaBr(p.fim)} · peso {num(p.peso)} · {p.situacao === "Fechado" ? "fechado" : "aberto"}</Texto>{gere && p.situacao !== "Fechado" ? <Botao rotulo="Editar" icone="edit" variante="secundario" descricao={`Editar ${p.nome}`} onPress={() => setPer({ p })} /> : null}</>)} />
          )}
          {regra ? <RegraDialog e={e} onFechar={() => setRegra(false)} onFeito={() => { setRegra(false); recarregar(); }} /> : null}
          {per ? <PeriodoDialog e={e} p={per.p} onFechar={() => setPer(null)} onFeito={() => { setPer(null); recarregar(); }} /> : null}
        </>
      ) : null}
    </Tela>
  );
}

function RegraDialog({ e, onFechar, onFeito }: { e: Esquema; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [nome, setNome] = useState(e.nome ?? "");
  const [regra, setRegra] = useState<RegraMedia>(e.regra!);
  const [recup, setRecup] = useState<RegraRecuperacao>(e.recuperacao!);
  const [nota, setNota] = useState(num(e.notaMinima));
  const [freq, setFreq] = useState(num(e.frequenciaMinima));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [confirma, setConfirma] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const notaN = numeroBr(nota), freqN = numeroBr(freq);
  function revisar() {
    const x: Record<string, string> = {};
    if (!nome.trim()) x.nome = "Dê um nome ao esquema.";
    if (notaN == null || notaN < 0) x.notaMinima = "Use um número como 6 ou 6,5.";
    if (freqN == null || freqN < 0 || freqN > 100) x.frequenciaMinima = "Use um percentual de 0 a 100.";
    setErros(x); setGeral(null);
    if (!Object.keys(x).length) setConfirma(true);
  }
  async function salvar() {
    setEnviando(true);
    try { await atualizarRegra(e.id!, { nome: nome.trim(), regra, recuperacao: recup, notaMinima: notaN!, frequenciaMinima: freqN! }); toast("Regra atualizada.", "sucesso"); onFeito(); }
    catch (x) { const d = distribuirErro(x, { nome: /nome/i }); setErros(d.campos); setGeral(d.geral); setConfirma(false); } finally { setEnviando(false); }
  }
  return (
    <>
      <Dialogo aberto={!confirma} titulo="Editar regra do esquema" onFechar={onFechar}
        acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Revisar e salvar" onPress={revisar} /></>}>
        <View style={{ gap: espaco.md }}>
          {geral ? <EstadoErro titulo="Não foi possível salvar" mensagem={geral} /> : null}
          <Campo rotulo="Nome do esquema" obrigatorio value={nome} onChangeText={setNome} erro={erros.nome} />
          <Escolha rotulo="Regra de média" valor={{ id: REGRAS.indexOf(regra), name: ROTULO_REGRA[regra] }} buscavel={false} buscar={buscaLista(REGRAS.map((r) => ROTULO_REGRA[r]))} onChange={(o) => setRegra(REGRAS[Number(o.id)]!)} />
          <Escolha rotulo="Recuperação" valor={{ id: RECUPS.indexOf(recup), name: ROTULO_RECUPERACAO[recup] }} buscavel={false} buscar={buscaLista(RECUPS.map((r) => ROTULO_RECUPERACAO[r]))} onChange={(o) => setRecup(RECUPS[Number(o.id)]!)} />
          <Campo rotulo="Média mínima" keyboardType="decimal-pad" value={nota} onChangeText={setNota} erro={erros.notaMinima} />
          <Campo rotulo="Frequência mínima (%)" keyboardType="decimal-pad" value={freq} onChangeText={setFreq} erro={erros.frequenciaMinima} />
        </View>
      </Dialogo>
      <ConfirmDialog aberto={confirma} titulo="Salvar a nova regra?" variante="primario" rotuloConfirmar="Salvar regra" carregando={enviando} onConfirmar={() => void salvar()} onCancelar={() => setConfirma(false)}
        mensagem={`Fica assim: ${efeitoDoEsquema({ periodos: e.periodos ?? [], regra, recuperacao: recup, notaMinima: notaN, frequenciaMinima: freqN })} ${AVISO_EMITIDOS}`} />
    </>
  );
}

function PeriodoDialog({ e, p, onFechar, onFeito }: { e: Esquema; p?: Periodo; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [l, setL] = useState<LinhaPer>(p ? linhaDe(p) : { nome: "", inicio: "", fim: "", peso: "1" });
  const [erro, setErro] = useState<string | undefined>();
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    // Valida contra os outros períodos do esquema: sem sobreposição.
    const outros = (e.periodos ?? []).filter((x) => x.id !== p?.id).map((x) => ({ nome: x.nome ?? "", inicio: x.inicio ?? "", fim: x.fim ?? "", peso: x.peso ?? 1 }));
    const novo = paraRequest(l);
    const v = validarPeriodos([...outros, novo])[outros.length];
    setErro(v); setGeral(null);
    if (v || enviando) return;
    setEnviando(true);
    try { await (p ? atualizarPeriodo(e.id!, p.id!, novo) : adicionarPeriodo(e.id!, novo)); toast(p ? "Período atualizado." : "Período incluído.", "sucesso"); onFeito(); }
    catch (x) { setGeral(distribuirErro(x).geral); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo={p ? "Editar período" : "Novo período"} onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Salvar período" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <EstadoErro titulo="Não foi possível salvar" mensagem={geral} /> : null}
        <CamposPeriodo l={l} onChange={(x) => setL((o) => ({ ...o, ...x }))} erro={erro} desabilitado={enviando} />
        <Texto variante="legenda" cor="textoSuave">{AVISO_EMITIDOS}</Texto>
      </View>
    </Dialogo>
  );
}
