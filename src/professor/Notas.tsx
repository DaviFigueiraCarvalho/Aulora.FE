import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { desfazerNota, listarAvaliacoes, listarNotas, type Avaliacao, type Esquema, type Nota } from "@/api/professor";
import { listarEnturmados, obterEsquema, type Enturmado } from "@/api/secretaria";
import { formatarNumero, lerNota } from "@/domain/media";
import { enviarEscrita } from "@/escrita/enviar";
import { lancarMediaDireta } from "@/api/mapao";
import { NOME_MEDIA_DIRETA } from "@/mapao/regras";
import { banco } from "@/offline/banco";
import { chaveDoAlvo, lerComCache, registrar } from "@/offline/motor";
import { useOnline } from "@/offline/useOnline";
import { useSync } from "@/offline/useSync";
import { Estado, useCarga } from "@/secretaria/comum";
import { ALVO_MIN, espaco, raio, tipografia } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Campo, Dialogo, EstadoErro, EstadoVazio, Superficie, Texto, useToast } from "@/ui";
import { AvisoSemRede, CASAS, Rodape, erroDeEscrita, todasAsPaginas } from "./comum";
import { montarLote, motivoDePeriodoFechado, parametrosDe, previaDaMedia, type Rascunho } from "./regras";

interface Ids { avaliacaoId: number; turmaId: number; disciplinaId: number; periodoId: number; esquemaId: number }

/** Notas de uma avaliação: lote com teclado numérico que avança sozinho, ou uma nota só; correção na própria linha. */
export function Notas(ids: Ids) {
  const { dados, erro, recarregar } = useCarga(async (s) => {
    // Maps não viram JSON: o cache guarda listas e a tela reconstrói
    const c = await lerComCache(`notas:${ids.avaliacaoId}`, async () => {
    const [esquema, avs, alunos] = await Promise.all([
      obterEsquema(ids.esquemaId, s),
      listarAvaliacoes({ turmaId: ids.turmaId, disciplinaId: ids.disciplinaId, periodoId: ids.periodoId }, s),
      todasAsPaginas((p) => listarEnturmados(ids.turmaId, p, "", s)),
    ]);
    const avaliacoes = avs.items ?? [];
    const notas: [number, Nota[]][] = await Promise.all(avaliacoes.map(async (a): Promise<[number, Nota[]]> => [a.id!, await todasAsPaginas((p) => listarNotas(a.id!, p, s))]));
    return { esquema, avaliacoes, notas, alunos: alunos.filter((a) => !a.fim) };
    });
    const notasPorAvaliacao = new Map(c.notas.map(([id, ns]): [number, Map<number, Nota>] => [id, new Map(ns.map((n) => [n.matriculaId!, n]))]));
    return { esquema: c.esquema, avaliacoes: c.avaliacoes, notasPorAvaliacao, alunos: c.alunos };
  }, [ids.avaliacaoId, ids.esquemaId]);

  if (erro || !dados) return <View style={{ padding: espaco.lg }}><Estado erro={erro} carregando rotulo="Carregando a lista de notas" onTentar={recarregar} /></View>;
  // avaliacaoId 0 = média direta do período: usa a avaliação "Média do período" se já existe; senão o servidor a cria no primeiro envio
  const atual = ids.avaliacaoId === 0
    ? dados.avaliacoes.find((a) => a.nome === NOME_MEDIA_DIRETA) ?? ({ id: 0, nome: NOME_MEDIA_DIRETA, valorMaximo: 10, peso: 1 } as Avaliacao)
    : dados.avaliacoes.find((a) => a.id === ids.avaliacaoId);
  if (!atual) return <View style={{ padding: espaco.lg }}><EstadoErro titulo="Avaliação não encontrada" mensagem="Ela não está mais disponível neste período." onTentar={recarregar} /></View>;
  const periodo = (dados.esquema.periodos ?? []).find((p) => p.id === ids.periodoId);
  return <Lancamento key={ids.avaliacaoId} ids={ids} dados={{ ...dados, atual, periodoNome: periodo?.nome, fechado: periodo?.situacao === "Fechado" }} recarregar={recarregar} />;
}

interface Carregado {
  esquema: Esquema;
  avaliacoes: Avaliacao[];
  notasPorAvaliacao: Map<number, Map<number, Nota>>;
  alunos: Enturmado[];
  atual: Avaliacao;
  periodoNome?: string | null;
  fechado: boolean;
}

function Lancamento({ dados, recarregar, ids }: { dados: Carregado; recarregar: () => void; ids: Ids }) {
  const t = useTema();
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const online = useOnline();
  const { atual, fechado } = dados;
  const maximo = atual.valorMaximo ?? 10;
  const media = ids.avaliacaoId === 0;
  const sync = useSync();
  // notas lançadas neste aparelho e ainda não confirmadas valem mais que o dado do servidor na tela
  const naFila = sync.itens.filter((i) => i.tipo === "Nota" && !i.remoto && i.alvo.startsWith(`nota:${atual.id}:`));
  const salvas = new Map<number, Nota>(dados.notasPorAvaliacao.get(atual.id!) ?? []);
  for (const i of naFila) { const m = i.corpo.matriculaId!; salvas.set(m, { ...(salvas.get(m) ?? { matriculaId: m }), valor: i.corpo.valor ?? 0, anulada: false }); }
  // quando um lançamento é confirmado, recarrega para pegar a versão oficial (base do próximo lançamento)
  const qtd = useRef(naFila.length);
  useEffect(() => { if (naFila.length < qtd.current) recarregar(); qtd.current = naFila.length; }, [naFila.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const emFila = new Set(naFila.map((i) => i.corpo.matriculaId));
  const p = parametrosDe(dados.esquema, CASAS);
  const [rascunho, setRascunho] = useState<Rascunho>({});
  const [foco, setFoco] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [desfazer, setDesfazer] = useState<number | null>(null);
  const refs = useRef<Record<number, ComponentRef<typeof TextInput> | null>>({});
  const alunos = dados.alunos;
  const lote = montarLote(rascunho, salvas, maximo);
  const textoDe = (id: number) => rascunho[id] ?? (salvas.get(id) && !salvas.get(id)!.anulada ? formatarNumero(salvas.get(id)!.valor, CASAS) : "");
  const avs = dados.avaliacoes.map((a) => ({ id: a.id!, peso: a.peso ?? 1, recuperacao: !!a.recuperacao }));

  const proximo = (id: number) => {
    const i = alunos.findIndex((a) => a.matriculaId === id);
    const prox = alunos[i + 1];
    if (prox) refs.current[prox.matriculaId!]?.focus(); else refs.current[id]?.blur();
  };
  const salvar = async () => {
    if (lote.invalidos.length || lote.itens.length === 0) return;
    setOcupado(true); setErro(null);
    try {
      if (media) { // média direta: o servidor só aceita online, sem fila
        await enviarEscrita("Nota", () => lancarMediaDireta({ turmaId: ids.turmaId, disciplinaId: ids.disciplinaId, periodoId: ids.periodoId, medias: lote.itens.map((i) => ({ matriculaId: i.matriculaId, valor: i.valor, versaoEsperada: i.versaoEsperada })) }));
        toast(lote.itens.length === 1 ? "Média salva." : `${lote.itens.length} médias salvas.`, "sucesso");
        setRascunho({}); recarregar();
        return;
      }
      const rota = `/professor/notas/${atual.id}?turmaId=${ids.turmaId}&disciplinaId=${ids.disciplinaId}&periodoId=${ids.periodoId}&esquemaId=${ids.esquemaId}`;
      let onde: "aparelho" | "servidor" = "servidor";
      for (const it of lote.itens) {
        const aluno = alunos.find((a) => a.matriculaId === it.matriculaId)?.nome ?? "Aluno";
        onde = (await registrar({
          tipo: "Nota", alvo: chaveDoAlvo.nota(atual.id!, it.matriculaId), rota,
          rotulo: `Nota ${formatarNumero(it.valor, CASAS)} · ${atual.nome}`, detalhe: aluno,
          corpo: { avaliacaoId: atual.id!, matriculaId: it.matriculaId, valor: it.valor, versaoBase: it.versaoEsperada },
        })).onde;
      }
      const n = lote.itens.length;
      toast(onde === "aparelho" ? (n === 1 ? "Nota salva. O envio ao servidor segue em segundo plano." : `${n} notas salvas. O envio ao servidor segue em segundo plano.`) : n === 1 ? "Nota salva." : `${n} notas salvas.`, "sucesso");
      setRascunho({}); if (onde === "servidor") recarregar();
    } catch (e) { setErro(erroDeEscrita(e)); } finally { setOcupado(false); }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={{ padding: espaco.lg, gap: espaco.md }} keyboardShouldPersistTaps="handled">
        <View style={{ gap: espaco.xs }}>
          <Texto variante="titulo">{atual.nome}</Texto>
          <Texto cor="textoSuave">{dados.periodoNome} · de 0 a {formatarNumero(maximo, 0)}{p.regra === "Ponderada" ? ` · peso ${atual.peso}` : ""}</Texto>
        </View>
        <AvisoSemRede />
        {fechado ? <Superficie tom="alt" accessibilityRole="alert"><Texto variante="corpoForte">Período fechado</Texto><Texto cor="textoSuave">{motivoDePeriodoFechado(dados.periodoNome)}</Texto></Superficie> : null}
        {alunos.length === 0 ? <Superficie><EstadoVazio titulo="Sem alunos na turma" descricao="Quando houver matrículas ativas, elas aparecem aqui." /></Superficie> : (
          <>
            <Texto variante="legenda" cor="textoSuave">{media ? "Média direta: vale no lugar do cálculo por avaliações. Apagar a nota volta ao cálculo. Precisa de internet." : "Média prévia: cálculo no aparelho. A média oficial é a do servidor."}</Texto>
            <View style={{ gap: espaco.sm }}>
              {alunos.map((a, i) => {
                const id = a.matriculaId!;
                const salva = salvas.get(id);
                const txt = textoDe(id);
                const invalido = lote.invalidos.includes(id);
                const mudou = rascunho[id] !== undefined && lerNota(rascunho[id], maximo) !== null && !invalido && lote.itens.some((x) => x.matriculaId === id);
                const previa = previaDaMedia({ matriculaId: id, avaliacoes: avs, notasPorAvaliacao: dados.notasPorAvaliacao, atualId: atual.id!, digitado: rascunho[id], maximo, p });
                return (
                  <View key={id} style={{ backgroundColor: t.superficie, borderWidth: foco === id ? 2 : 1, borderColor: invalido ? t.erro : foco === id ? t.foco : t.borda, borderRadius: raio.md, padding: espaco.md, gap: espaco.xs }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: espaco.md }}>
                      <View style={{ flex: 1 }}>
                        <Texto variante="corpoForte" numberOfLines={2}>{a.nome}</Texto>
                        <Texto variante="legenda" cor="textoSuave">
                          {media ? (salva && !salva.anulada ? "Média lançada direto" : "Sem média direta") : previa !== null ? `Média prévia ${formatarNumero(previa, CASAS)}${previa < p.notaMinima ? " · abaixo da mínima" : ""}` : "Sem média ainda"}
                        </Texto>
                      </View>
                      <TextInput
                        ref={(r) => { refs.current[id] = r; }}
                        value={txt}
                        editable={!fechado}
                        onChangeText={(v) => setRascunho((r) => ({ ...r, [id]: v }))}
                        onFocus={() => setFoco(id)}
                        onBlur={() => setFoco((f) => (f === id ? null : f))}
                        onSubmitEditing={() => proximo(id)}
                        blurOnSubmit={false}
                        selectTextOnFocus
                        keyboardType="decimal-pad"
                        inputMode="decimal"
                        returnKeyType={i === alunos.length - 1 ? "done" : "next"}
                        accessibilityLabel={`Nota de ${a.nome}`}
                        aria-invalid={invalido}
                        placeholderTextColor={t.textoSuave}
                        placeholder="–"
                        style={[tipografia.subtitulo, { width: 84, minHeight: ALVO_MIN + 8, textAlign: "center", color: t.texto, borderRadius: raio.md, borderWidth: 1, borderColor: invalido ? t.erro : mudou ? t.principalTexto : t.borda, backgroundColor: fechado ? t.desabilitado : t.superficieAlt, fontVariant: ["tabular-nums"] }]}
                      />
                    </View>
                    {invalido ? <Texto variante="legenda" cor="erro" accessibilityRole="alert">Use um número de 0 a {formatarNumero(maximo, 0)}, com até duas casas.</Texto> : null}
                    {emFila.has(id) ? <Texto variante="legenda" cor="textoSuave">Salva no aparelho · aguardando envio</Texto> : null}
                    {salva && !salva.anulada && !fechado && online && !emFila.has(id) && rascunho[id] === undefined ? (
                      <Pressable onPress={() => setDesfazer(id)} accessibilityRole="button" accessibilityLabel={`Desfazer a nota de ${a.nome}`} style={{ alignSelf: "flex-start", minHeight: ALVO_MIN, justifyContent: "center" }}>
                        <Texto variante="rotulo" cor="principalTexto">Desfazer nota</Texto>
                      </Pressable>
                    ) : salva?.anulada ? <Texto variante="legenda" cor="textoSuave">Nota desfeita.</Texto> : null}
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>
      <View style={{ backgroundColor: t.superficie }}>
        {erro ? <View style={{ padding: espaco.md }}><EstadoErro titulo="Não foi possível salvar" mensagem={erro} onTentar={() => void salvar()} /></View> : null}
        <Rodape>
          <Texto variante="corpoForte" cor={lote.invalidos.length ? "erro" : "texto"}>
            {lote.invalidos.length ? `${lote.invalidos.length} ${lote.invalidos.length === 1 ? "valor inválido" : "valores inválidos"}` : lote.itens.length ? `${lote.itens.length} ${lote.itens.length === 1 ? "alteração" : "alterações"}` : "Sem alterações"}
          </Texto>
          <View style={{ flexDirection: "row", gap: espaco.sm }}>
            {foco !== null ? <Botao rotulo="Próximo" variante="secundario" onPress={() => proximo(foco)} /> : null}
            <Botao rotulo={lote.itens.length > 1 ? `Salvar ${lote.itens.length} ${media ? "médias" : "notas"}` : media ? "Salvar média" : "Salvar nota"} onPress={() => void salvar()} carregando={ocupado} desabilitado={fechado || (!online && (media || !banco.persistente)) || lote.invalidos.length > 0 || lote.itens.length === 0} />
          </View>
        </Rodape>
        <View style={{ height: ins.bottom }} />
      </View>
      <Desfazer aberto={desfazer !== null} onFechar={() => setDesfazer(null)}
        aoConfirmar={async (motivo) => { await enviarEscrita("Nota", () => desfazerNota(atual.id!, desfazer!, motivo)); toast("Nota desfeita.", "sucesso"); setDesfazer(null); recarregar(); }} />
    </View>
  );
}

function Desfazer({ aberto, onFechar, aoConfirmar }: { aberto: boolean; onFechar: () => void; aoConfirmar: (motivo: string) => Promise<void> }) {
  const [motivo, setMotivo] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const ok = motivo.trim().length >= 3;
  return (
    <Dialogo aberto={aberto} titulo="Desfazer nota" onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Desfazer nota" variante="destrutivo" desabilitado={!ok} carregando={ocupado}
        onPress={() => { setOcupado(true); setErro(null); aoConfirmar(motivo.trim()).then(() => setMotivo("")).catch((e) => setErro(erroDeEscrita(e))).finally(() => setOcupado(false)); }} /></>}>
      <View style={{ gap: espaco.md }}>
        <Texto>A nota some do cálculo e o histórico guarda quem desfez e por quê. Você pode lançar de novo depois.</Texto>
        <Campo rotulo="Motivo" obrigatorio value={motivo} onChangeText={setMotivo} maxLength={200} />
        {erro ? <EstadoErro mensagem={erro} /> : null}
      </View>
    </Dialogo>
  );
}
