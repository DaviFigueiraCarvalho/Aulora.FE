import { useState } from "react";
import { Pressable, View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { baixarPdf, emitirDocumento, listarDocumentos, obterDocumento, type Documento, type DocumentoResumo, type TipoDocumento } from "@/api/gestao";
import { listarDisciplinas } from "@/api/pendente/turmaDisciplinas";
import { listarEsquemas, obterTurma } from "@/api/secretaria";
import { entregarArquivo, ROTULO_ENTREGA } from "@/mapao/arquivo";
import { esquemaDaTurma } from "@/professor/regras";
import { Escolha, Estado, Linha, Lista, Paginador, SeletorAno, buscaAlunos, buscaTurmas, useAnoLetivo, useCarga, type Opcao } from "@/secretaria/comum";
import { useTelaSensivel } from "@/seguranca/tela";
import { ALVO_MIN, espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Dialogo, EstadoVazio, Superficie, Tela, Texto, useToast } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { DOCUMENTOS, defDoc, montarEmissao, nomeArquivoDoc, rotuloDoc } from "./regras";

const quando = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");
const buscaDisc = async (page: number, q: string) => ((await listarDisciplinas(q, page)).items ?? []).map((d) => ({ id: d.id!, name: d.nome ?? "" }));

function useEntregaPdf() {
  const toast = useToast();
  const [ocupado, setOcupado] = useState<number | null>(null);
  const entregar = async (id: number, titulo?: string | null) => {
    setOcupado(id);
    try { await entregarArquivo(nomeArquivoDoc(titulo, id), await baixarPdf(id), "application/pdf"); }
    catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(null); }
  };
  return { ocupado, entregar };
}

/** Conteúdo congelado do documento, como o servidor o montou (nada recalculado aqui). */
function Previa({ doc, onFechar }: { doc: Documento; onFechar: () => void }) {
  const t = useTema();
  const { ocupado, entregar } = useEntregaPdf();
  const c = doc.conteudo;
  const id = doc.documento?.id ?? 0;
  return (
    <Dialogo aberto titulo={c?.titulo ?? "Documento"} onFechar={onFechar}
      acoes={<><Botao rotulo="Fechar" variante="fantasma" onPress={onFechar} /><Botao rotulo={ROTULO_ENTREGA} carregando={ocupado === id} onPress={() => void entregar(id, c?.titulo)} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto variante="legenda" cor="textoSuave">{c?.escolaNome} · emitido em {quando(c?.emitidoEmUtc)}</Texto>
        {c?.regra ? <Texto variante="legenda" cor="textoSuave">{c.regra}</Texto> : null}
        {(c?.blocos ?? []).map((b, i) => (
          <View key={i} style={{ gap: espaco.xs }}>
            {b.titulo ? <Texto variante="subtitulo">{b.titulo}</Texto> : null}
            {b.texto ? <Texto>{b.texto}</Texto> : null}
            {b.colunas?.length ? (
              <View style={{ borderWidth: 1, borderColor: t.borda, borderRadius: raio.sm }}>
                <View style={{ flexDirection: "row", backgroundColor: t.superficieAlt, padding: espaco.sm, gap: espaco.sm }}>
                  {b.colunas.map((x, j) => <Texto key={j} variante="rotulo" cor="textoSuave">{x}</Texto>)}
                </View>
                {(b.linhas ?? []).map((l, j) => (
                  <View key={j} style={{ flexDirection: "row", padding: espaco.sm, gap: espaco.sm, borderTopWidth: 1, borderColor: t.borda }}>
                    {(l as unknown[]).map((v, k) => <Texto key={k} variante="legenda">{String(v ?? "")}</Texto>)}
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}
      </View>
    </Dialogo>
  );
}

function Tipo({ d, ativo, onPress }: { d: (typeof DOCUMENTOS)[number]; ativo: boolean; onPress: () => void }) {
  const t = useTema();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: ativo }} accessibilityLabel={`${d.rotulo}. ${d.ajuda}`}
      style={(s: EstadoPressable) => [{ minHeight: ALVO_MIN, flexDirection: "row", alignItems: "center", gap: espaco.md, paddingVertical: espaco.sm, paddingHorizontal: espaco.md, borderRadius: raio.sm, backgroundColor: ativo ? t.principalSuave : s.hovered ? t.superficieAlt : "transparent" }, s.focused && anelFoco(t)]}>
      <View style={{ width: 20, height: 20, borderRadius: raio.pilula, borderWidth: 2, borderColor: ativo ? t.principal : t.textoSuave, alignItems: "center", justifyContent: "center" }}>
        {ativo ? <View style={{ width: 10, height: 10, borderRadius: raio.pilula, backgroundColor: t.principal }} /> : null}
      </View>
      <View style={{ flexShrink: 1 }}>
        <Texto variante="corpoForte">{d.rotulo}</Texto>
        <Texto variante="legenda" cor="textoSuave">{d.ajuda}</Texto>
      </View>
    </Pressable>
  );
}

function Emitir({ inicial, onEmitido }: { inicial: TipoDocumento; onEmitido: () => void }) {
  // `key={inicial}` no pai: trocar de atalho recria o formulário limpo.
  const toast = useToast();
  const anos = useAnoLetivo();
  const [tipo, setTipo] = useState<TipoDocumento>(inicial);
  const [aluno, setAluno] = useState<Opcao>(null);
  const [turma, setTurma] = useState<Opcao>(null);
  const [disc, setDisc] = useState<Opcao>(null);
  const [periodo, setPeriodo] = useState<Opcao>(null);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [previa, setPrevia] = useState<Documento | null>(null);
  const campos = defDoc(tipo).campos;

  // Períodos vêm do esquema da turma escolhida (calendário da escola).
  const usaPeriodo = campos.includes("periodo");
  const per = useCarga(async (sinal) => {
    if (!turma || !usaPeriodo) return [];
    const t = await obterTurma(Number(turma.id), sinal);
    const es = esquemaDaTurma((await listarEsquemas(t.anoLetivoId!, sinal)).items ?? [], t);
    return (es?.periodos ?? []).map((p) => ({ id: p.id!, name: p.nome ?? "" }));
  }, [turma?.id, usaPeriodo]);
  const periodos = per.dados ?? [];

  async function emitir() {
    const { corpo, faltando } = montarEmissao(tipo, { aluno: aluno ? Number(aluno.id) : null, ano: anos.ano?.id ?? null, turma: turma ? Number(turma.id) : null, disciplina: disc ? Number(disc.id) : null, periodo: periodo ? Number(periodo.id) : null });
    setAvisos(faltando); setErro(null);
    if (faltando.length || enviando) return;
    setEnviando(true);
    try { const d = await emitirDocumento(corpo); setPrevia(d); toast("Documento emitido.", "sucesso"); onEmitido(); }
    catch (e) { setErro(mensagemDeErro(e)); } finally { setEnviando(false); }
  }

  return (
    <Superficie>
      <View style={{ gap: espaco.lg }}>
        <Texto variante="subtitulo">Emitir documento</Texto>
        <View accessibilityRole="radiogroup" style={{ gap: 2 }}>
          {DOCUMENTOS.map((d) => <Tipo key={d.tipo} d={d} ativo={d.tipo === tipo} onPress={() => { setTipo(d.tipo); setAvisos([]); setErro(null); }} />)}
        </View>
        <View style={{ gap: espaco.md }}>
          {campos.includes("aluno") ? <Escolha rotulo="Aluno" obrigatorio valor={aluno} onChange={setAluno} buscar={buscaAlunos} /> : null}
          {campos.includes("ano") || campos.includes("turma") ? <Linha><SeletorAno ano={anos.ano} anos={anos.anos} onChange={(a) => { anos.escolher(a); setTurma(null); }} /></Linha> : null}
          {campos.includes("turma") ? <Escolha rotulo="Turma" obrigatorio valor={turma} onChange={(o) => { setTurma(o); setPeriodo(null); }} buscar={buscaTurmas(anos.ano?.id)} /> : null}
          {campos.includes("disciplina") ? <Escolha rotulo="Disciplina" obrigatorio valor={disc} onChange={setDisc} buscar={buscaDisc} /> : null}
          {campos.includes("periodo") ? <Escolha rotulo="Período" obrigatorio valor={periodo} buscavel={false} desabilitado={!turma} placeholder={turma ? undefined : "Escolha a turma primeiro"} onChange={setPeriodo} buscar={async (p) => (p > 1 ? [] : periodos)} /> : null}
        </View>
        {avisos.length ? <View accessibilityLiveRegion="polite">{avisos.map((a) => <Texto key={a} cor="erro">{a}</Texto>)}</View> : null}
        {erro ?? per.erro ? <Texto cor="erro" accessibilityLiveRegion="polite">{erro ?? per.erro}</Texto> : null}
        <Texto variante="legenda" cor="textoSuave">O documento emitido fica congelado. Se algo mudar depois, é preciso emitir um novo.</Texto>
        <Linha><Botao rotulo={`Emitir ${rotuloDoc(tipo).toLowerCase()}`} icone="description" carregando={enviando} onPress={() => void emitir()} /></Linha>
      </View>
      {previa ? <Previa doc={previa} onFechar={() => setPrevia(null)} /> : null}
    </Superficie>
  );
}

function Emitidos({ versao }: { versao: number }) {
  const [pagina, setPagina] = useState(1);
  const [tipo, setTipo] = useState<Opcao>(null);
  const [aberto, setAberto] = useState<Documento | null>(null);
  const toast = useToast();
  const { ocupado, entregar } = useEntregaPdf();
  const { dados, erro, recarregar } = useCarga((s) => listarDocumentos({ page: pagina, tipo: (tipo?.id as TipoDocumento | undefined) || undefined }, s), [pagina, tipo?.id, versao]);
  const ver = async (d: DocumentoResumo) => { try { setAberto(await obterDocumento(d.id!)); } catch (e) { toast(mensagemDeErro(e), "erro"); } };
  const itens = dados?.items ?? [];
  return (
    <View style={{ gap: espaco.md }}>
      <Texto variante="subtitulo">Emitidos</Texto>
      <Linha>
        <Escolha rotulo="Tipo" valor={tipo} buscavel={false} placeholder="Todos" onChange={(o) => { setTipo(o.id === "" ? null : o); setPagina(1); }}
          buscar={async (p) => (p > 1 ? [] : [{ id: "", name: "Todos" }, ...DOCUMENTOS.map((d) => ({ id: d.tipo, name: d.rotulo }))])} />
      </Linha>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando documentos" />
      {dados && !erro ? (itens.length === 0 ? <EstadoVazio titulo="Nenhum documento emitido" descricao="Os documentos emitidos aparecem aqui, na ordem em que foram gerados." /> : (
        <>
          <Lista linhas={itens} chave={(d) => d.id!} rotuloLinha={(d) => `Ver ${d.titulo}`} abrir={(d) => void ver(d)}
            colunas={[
              { titulo: "Documento", flex: 3, celula: (d) => <Texto>{d.titulo}</Texto> },
              { titulo: "Emitido em", celula: (d) => <Texto cor="textoSuave">{quando(d.emitidoEmUtc)}</Texto> },
              { titulo: "", alinharDireita: true, celula: (d) => <Botao rotulo="PDF" icone="picture-as-pdf" variante="fantasma" descricao={`Baixar PDF de ${d.titulo}`} carregando={ocupado === d.id} onPress={() => void entregar(d.id!, d.titulo)} /> },
            ]}
            cartao={(d) => (<><Texto variante="corpoForte">{d.titulo}</Texto><Texto cor="textoSuave">{rotuloDoc(d.tipo)} · {quando(d.emitidoEmUtc)}</Texto></>)} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 15} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
      {aberto ? <Previa doc={aberto} onFechar={() => setAberto(null)} /> : null}
    </View>
  );
}

/** Secretaria/Direção: emissão em poucos cliques e histórico dos documentos já emitidos. `tipo` abre já no documento do atalho do painel. */
export function Documentos({ tipo = "Boletim" }: { tipo?: TipoDocumento }) {
  useTelaSensivel();
  const [versao, setVersao] = useState(0);
  return (
    <Tela>
      <Texto variante="titulo">Documentos</Texto>
      <Emitir key={tipo} inicial={tipo} onEmitido={() => setVersao((v) => v + 1)} />
      <Emitidos versao={versao} />
    </Tela>
  );
}
