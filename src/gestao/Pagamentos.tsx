import { useState } from "react";
import { View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { lancarMensalidade, listarPagamentos, pagarMensalidade, type Mensalidade, type SituacaoPagamento } from "@/api/gestao";
import { obterAluno } from "@/api/secretaria";
import { Escolha, Estado, Linha, Lista, Paginador, buscaAlunos, useCarga, useDebounce, type Opcao } from "@/secretaria/comum";
import { dataBrParaIso, mascaraData } from "@/secretaria/regras";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoVazio, Tela, Texto, useToast } from "@/ui";
import { ROTULO_PAGAMENTO, centavosDe, dataBr, hojeIso, reais } from "./regras";

/** A mensalidade só traz o id do aluno (ver ENDPOINTS_PENDENTES.md); o nome é buscado uma vez por aluno da página. */
const nomesDeAluno = new Map<number, string>();
async function comNomes(pg: { items?: Mensalidade[] | null; page?: number; pageSize?: number; total?: number }, s: AbortSignal) {
  const ids = [...new Set((pg.items ?? []).map((m) => m.alunoId!).filter((i) => !nomesDeAluno.has(i)))];
  await Promise.all(ids.map((i) => obterAluno(i, s).then((a) => nomesDeAluno.set(i, a.nome ?? "")).catch(() => undefined)));
  return pg;
}
const nomeDe = (m: Mensalidade) => nomesDeAluno.get(m.alunoId!) ?? `Aluno nº ${m.alunoId}`;

const FILTROS: { id: SituacaoPagamento | ""; name: string }[] = [{ id: "", name: "Todos" }, { id: "EmAberto", name: "Em aberto" }, { id: "Atrasado", name: "Atrasado" }, { id: "Pago", name: "Pago" }];

function Lancar({ onFechar, onFeito }: { onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [aluno, setAluno] = useState<Opcao>(null);
  const [comp, setComp] = useState("");
  const [valor, setValor] = useState("");
  const [venc, setVenc] = useState("");
  const [desc, setDesc] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    const e: Record<string, string> = {};
    const c = centavosDe(valor), v = dataBrParaIso(venc);
    if (!aluno) e.aluno = "Escolha o aluno.";
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(comp.trim())) e.comp = "Use aaaa-mm (ex.: 2026-03).";
    if (!c) e.valor = "Informe um valor maior que zero.";
    if (!v) e.venc = "Informe uma data válida.";
    setErros(e); setGeral(null);
    if (Object.keys(e).length || enviando) return;
    setEnviando(true);
    try { await lancarMensalidade({ alunoId: Number(aluno!.id), competencia: comp.trim(), valorCentavos: c!, vencimento: v!, descricao: desc.trim() || null }); toast("Mensalidade lançada.", "sucesso"); onFeito(); }
    catch (x) { setGeral(mensagemDeErro(x)); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo="Lançar mensalidade" onFechar={onFechar} acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Lançar" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        {geral ? <Texto cor="erro" accessibilityLiveRegion="polite">{geral}</Texto> : null}
        <Escolha rotulo="Aluno" obrigatorio valor={aluno} onChange={setAluno} buscar={buscaAlunos} />
        {erros.aluno ? <Texto cor="erro">{erros.aluno}</Texto> : null}
        <Campo rotulo="Competência" obrigatorio placeholder="2026-03" value={comp} onChangeText={setComp} erro={erros.comp} autoCapitalize="none" />
        <Campo rotulo="Valor (R$)" obrigatorio keyboardType="decimal-pad" value={valor} onChangeText={setValor} erro={erros.valor} />
        <Campo rotulo="Vencimento" obrigatorio placeholder="dd/mm/aaaa" keyboardType="number-pad" value={venc} onChangeText={(t) => setVenc(mascaraData(t))} erro={erros.venc} />
        <Campo rotulo="Descrição" value={desc} onChangeText={setDesc} />
      </View>
    </Dialogo>
  );
}

function Pagar({ m, onFechar, onFeito }: { m: Mensalidade; onFechar: () => void; onFeito: () => void }) {
  const toast = useToast();
  const [data, setData] = useState(dataBr(hojeIso()));
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  async function enviar() {
    const iso = dataBrParaIso(data);
    if (!iso) { setErro("Informe uma data válida."); return; }
    setEnviando(true); setErro(null);
    try { await pagarMensalidade(m.id!, iso); toast("Pagamento registrado.", "sucesso"); onFeito(); }
    catch (x) { setErro(mensagemDeErro(x)); } finally { setEnviando(false); }
  }
  return (
    <Dialogo aberto titulo="Registrar pagamento" onFechar={onFechar} acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Registrar pagamento" carregando={enviando} onPress={() => void enviar()} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto>{m.descricao || `Competência ${m.competencia}`} · {reais(m.valorCentavos)}</Texto>
        <Campo rotulo="Data do pagamento" obrigatorio keyboardType="number-pad" value={data} onChangeText={(t) => setData(mascaraData(t))} erro={erro} />
      </View>
    </Dialogo>
  );
}

/** Pagamentos simples (pago / em aberto / atrasado): sem gateway, a secretaria registra. */
export function Pagamentos() {
  useTelaSensivel();
  const [pagina, setPagina] = useState(1);
  const [filtro, setFiltro] = useState<Opcao>(null);
  const [q, setQ] = useState("");
  const busca = useDebounce(q.trim());
  const [lancando, setLancando] = useState(false);
  const [pagando, setPagando] = useState<Mensalidade | null>(null);
  const sit = (filtro?.id || undefined) as SituacaoPagamento | undefined;
  const { dados, erro, recarregar } = useCarga(async (s) => comNomes(await listarPagamentos({ situacao: sit, q: busca || undefined, page: pagina }, s), s), [sit, busca, pagina]);
  const itens = dados?.items ?? [];
  const acao = (m: Mensalidade) => (m.situacao === "Pago" ? <Texto variante="legenda" cor="textoSuave">Pago em {dataBr(m.pagoEm)}</Texto> : <Botao rotulo="Registrar pagamento" icone="paid" variante="secundario" descricao={`Registrar pagamento de ${m.competencia}`} onPress={() => setPagando(m)} />);
  return (
    <Tela larga>
      <Linha><View style={{ flexGrow: 1 }}><Texto variante="titulo">Pagamentos</Texto></View><Botao rotulo="Lançar mensalidade" icone="add" onPress={() => setLancando(true)} /></Linha>
      <Linha>
        <Escolha rotulo="Situação" buscavel={false} valor={filtro ?? FILTROS[0]!} onChange={(o) => { setFiltro(o); setPagina(1); }} buscar={async (p) => (p > 1 ? [] : FILTROS)} />
        <View style={{ flexGrow: 2, flexBasis: 240 }}><Campo rotulo="Buscar por aluno" value={q} onChangeText={(v) => { setQ(v); setPagina(1); }} /></View>
      </Linha>
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando pagamentos" />
      {dados && !erro ? (itens.length === 0 ? <EstadoVazio titulo="Nenhum pagamento encontrado" descricao="Lance a primeira mensalidade ou mude o filtro." /> : (
        <>
          <Lista linhas={itens} chave={(m) => m.id!} rotuloLinha={() => ""}
            colunas={[
              { titulo: "Aluno", flex: 2, celula: (m) => <Texto variante="corpoForte">{nomeDe(m)}</Texto> },
              { titulo: "Competência", celula: (m) => <><Texto>{m.competencia}</Texto>{m.descricao ? <Texto variante="legenda" cor="textoSuave">{m.descricao}</Texto> : null}</> },
              { titulo: "Vencimento", celula: (m) => <Texto>{dataBr(m.vencimento)}</Texto> },
              { titulo: "Valor", celula: (m) => <Texto>{reais(m.valorCentavos)}</Texto> },
              { titulo: "Situação", celula: (m) => <Texto cor={m.situacao === "Atrasado" ? "erro" : m.situacao === "Pago" ? "sucesso" : "texto"}>{ROTULO_PAGAMENTO[m.situacao ?? ""] ?? m.situacao}</Texto> },
              { titulo: "", flex: 2, alinharDireita: true, celula: acao },
            ]}
            cartao={(m) => (<><Texto variante="corpoForte">{nomeDe(m)}</Texto><Texto>{m.competencia} · {reais(m.valorCentavos)}</Texto><Texto cor={m.situacao === "Atrasado" ? "erro" : "textoSuave"}>{ROTULO_PAGAMENTO[m.situacao ?? ""]} · vence em {dataBr(m.vencimento)}</Texto>{acao(m)}</>)} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 20} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
      {lancando ? <Lancar onFechar={() => setLancando(false)} onFeito={() => { setLancando(false); recarregar(); }} /> : null}
      {pagando ? <Pagar key={pagando.id} m={pagando} onFechar={() => setPagando(null)} onFeito={() => { setPagando(null); recarregar(); }} /> : null}
    </Tela>
  );
}
