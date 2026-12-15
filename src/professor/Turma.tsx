import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { listarAvaliacoes, resumoDeAulas } from "@/api/professor";
import { listarDisciplinas } from "@/api/pendente/turmaDisciplinas";
import { listarEsquemas, listarTurmas, obterTurma } from "@/api/secretaria";
import { Escolha, Estado, Lista, SeletorAno, useAnoLetivo, useCarga, type Opcao } from "@/secretaria/comum";
import { NOME_MEDIA_DIRETA } from "@/mapao/regras";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, EstadoVazio, Superficie, Tela, Texto } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { AvisoSemRede } from "./comum";
import { esquemaDaTurma, isoLocal, periodoAtual } from "./regras";

/** Aba Turmas: turmas do ano; escolhe uma para ver avaliações e lançar notas. */
export function Turmas() {
  const r = useRouter();
  const anos = useAnoLetivo();
  const anoId = anos.ano?.id;
  const { dados, erro, recarregar } = useCarga((s) => (anoId ? listarTurmas({ anoLetivoId: anoId, arquivada: false, page: 1, pageSize: 100 }, s) : Promise.resolve(null)), [anoId]);
  const itens = dados?.items ?? [];
  return (
    <Tela>
      <Texto variante="titulo">Turmas</Texto>
      <AvisoSemRede />
      <Estado erro={anos.erro ?? erro} carregando={anos.carregando || (!!anoId && dados === null && !erro)} onTentar={anos.erro ? anos.recarregar : recarregar} rotulo="Carregando turmas" />
      {anos.ano ? <View style={{ flexDirection: "row" }}><SeletorAno ano={anos.ano} anos={anos.anos} onChange={anos.escolher} /></View> : null}
      {!anos.carregando && !anos.erro && !anos.ano ? <Superficie><EstadoVazio titulo="Nenhum ano letivo cadastrado" descricao="A secretaria precisa cadastrar o ano letivo." /></Superficie> : null}
      {dados && !erro ? (itens.length === 0 ? <Superficie><EstadoVazio titulo="Nenhuma turma para você neste ano" descricao="Se você deveria ter turmas, peça à secretaria para conferir o seu vínculo." /></Superficie> : (
        <Lista linhas={itens} chave={(t) => t.id!} abrir={(t) => r.push(`/professor/turma/${t.id}` as Href)} rotuloLinha={(t) => `Abrir ${t.nomeExibido}`}
          colunas={[{ titulo: "Turma", flex: 2, celula: (t) => <Texto variante="corpoForte">{t.nomeExibido}</Texto> }, { titulo: "Turno", celula: (t) => <Texto cor="textoSuave">{t.turno ?? ""}</Texto> }]}
          cartao={(t) => <View style={{ minHeight: 44, justifyContent: "center" }}><Texto variante="corpoForte">{t.nomeExibido}</Texto>{t.turno ? <Texto variante="legenda" cor="textoSuave">{t.turno}</Texto> : null}</View>} />
      )) : null}
    </Tela>
  );
}

const buscaDisciplinas = async (page: number, q: string) =>
  ((await listarDisciplinas(q, page)).items ?? []).map((d) => ({ id: d.id!, name: d.nome ?? "" }));

/** Detalhe da turma: disciplina + período → avaliações definidas pela escola → notas. */
export function TurmaDetalhe({ id, disciplinaInicial = null }: { id: number; disciplinaInicial?: Opcao }) {
  const t = useTema();
  const r = useRouter();
  const hoje = isoLocal(new Date());
  const [disc, setDisc] = useState<Opcao>(disciplinaInicial);
  const [periodoEscolhido, setPeriodoEscolhido] = useState<Opcao>(null);
  const base = useCarga(async (s) => {
    const turma = await obterTurma(id, s);
    const esquemas = (await listarEsquemas(turma.anoLetivoId!, s)).items ?? [];
    return { turma, esquema: esquemaDaTurma(esquemas, turma) };
  }, [id]);
  const esquema = base.dados?.esquema ?? null;
  const periodos = esquema?.periodos ?? [];
  const padrao = esquema ? periodoAtual(esquema, hoje) : null;
  const periodo = periodos.find((p) => p.id === periodoEscolhido?.id) ?? padrao;
  const chave = disc && periodo ? { turmaId: id, disciplinaId: disc.id as number, periodoId: periodo.id! } : null;
  const lista = useCarga(async (s) => {
    if (!chave) return null;
    const [avs, resumo] = await Promise.all([listarAvaliacoes(chave, s), resumoDeAulas(chave, s)]);
    return { avs: avs.items ?? [], resumo };
  }, [chave?.turmaId, chave?.disciplinaId, chave?.periodoId]);

  const avs = (lista.dados?.avs ?? []).filter((a) => a.nome !== NOME_MEDIA_DIRETA);
  return (
    <Tela>
      <Texto variante="titulo">{base.dados?.turma.nomeExibido ?? "Turma"}</Texto>
      <View style={{ flexDirection: "row" }}><Botao rotulo="Média do período e mapão" variante="secundario" onPress={() => r.push(`/professor/mapao?turmaId=${id}` as Href)} /></View>
      <AvisoSemRede />
      <Estado erro={base.erro} carregando={base.dados === null && !base.erro} onTentar={base.recarregar} rotulo="Carregando a turma" />
      {base.dados && !esquema ? <Superficie><EstadoVazio titulo="Esta turma ainda não tem períodos" descricao="A secretaria define os períodos (bimestres, trimestres) no calendário." /></Superficie> : null}
      {esquema ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.md }}>
            <View style={{ flexGrow: 1, flexBasis: 220 }}><Escolha rotulo="Disciplina" valor={disc} onChange={setDisc} buscar={buscaDisciplinas} placeholder="Escolha a disciplina" /></View>
            <View style={{ flexGrow: 1, flexBasis: 220 }}>
              <Escolha rotulo="Período" buscavel={false} valor={periodo ? { id: periodo.id!, name: periodo.nome ?? "" } : null} onChange={setPeriodoEscolhido}
                buscar={async (page) => (page > 1 ? [] : periodos.map((p) => ({ id: p.id!, name: `${p.nome}${p.situacao === "Fechado" ? " (fechado)" : ""}` })))} />
            </View>
          </View>
          {!disc ? <Texto cor="textoSuave">Escolha a disciplina para ver as avaliações.</Texto> : null}
          {chave ? <Estado erro={lista.erro} carregando={lista.dados === null && !lista.erro} onTentar={lista.recarregar} rotulo="Carregando avaliações" /> : null}
          {lista.dados ? (
            <>
              <Texto cor="textoSuave">Aulas dadas: {lista.dados.resumo.dadas ?? 0}{lista.dados.resumo.previstas ? ` de ${lista.dados.resumo.previstas} previstas` : ""}</Texto>
              <Superficie semPadding>
                <Pressable accessibilityRole="button" accessibilityLabel="Lançar só a média do período"
                  onPress={() => r.push(`/professor/notas/0?turmaId=${id}&disciplinaId=${chave!.disciplinaId}&periodoId=${chave!.periodoId}&esquemaId=${esquema.id}` as Href)}
                  style={(s: EstadoPressable) => [{ flexDirection: "row", alignItems: "center", gap: espaco.md, minHeight: 56, paddingHorizontal: espaco.lg, borderRadius: raio.md }, s.focused && anelFoco(t)]}>
                  <View style={{ flex: 1 }}><Texto variante="corpoForte">Média do período</Texto><Texto variante="legenda" cor="textoSuave">Só a média de cada aluno, sem notas individuais</Texto></View>
                  <Texto variante="rotulo" cor="principalTexto">Lançar média</Texto>
                </Pressable>
              </Superficie>
              {avs.length === 0 ? (
                <Texto cor="textoSuave">Nenhuma avaliação neste período. A escola define as avaliações (Av1, Trabalho...); fale com a coordenação se faltar alguma.</Texto>
              ) : (
                <Superficie semPadding>
                  {avs.map((a, i) => (
                    <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`Lançar notas de ${a.nome}`}
                      onPress={() => r.push(`/professor/notas/${a.id}?turmaId=${id}&disciplinaId=${chave!.disciplinaId}&periodoId=${chave!.periodoId}&esquemaId=${esquema.id}` as Href)}
                      style={(s: EstadoPressable) => [{ flexDirection: "row", alignItems: "center", gap: espaco.md, minHeight: 56, paddingHorizontal: espaco.lg, borderTopWidth: i ? 1 : 0, borderColor: t.borda, borderRadius: raio.md }, s.focused && anelFoco(t)]}>
                      <View style={{ flex: 1 }}><Texto variante="corpoForte">{a.nome}</Texto>{a.recuperacao ? <Texto variante="legenda" cor="textoSuave">Recuperação</Texto> : null}</View>
                      <Texto variante="rotulo" cor="principalTexto">Lançar notas</Texto>
                    </Pressable>
                  ))}
                </Superficie>
              )}
            </>
          ) : null}
        </>
      ) : null}
    </Tela>
  );
}
