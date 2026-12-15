import { memo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { ErroApi } from "@/api/client";
import { listarAulas, obterChamada, type Aula, type Presenca } from "@/api/professor";
import { listarEnturmados } from "@/api/secretaria";
import { banco } from "@/offline/banco";
import { aulasDoDiaEmCache, cacheDeAlunos, chaveDoAlvo, lancamentosPorAlvo, lerComCache, registrar } from "@/offline/motor";
import { useOnline } from "@/offline/useOnline";
import { Estado, useCarga } from "@/secretaria/comum";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Campo, EstadoErro, Superficie, Texto, useToast } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { AvisoSemRede, Rodape, erroDeEscrita, todasAsPaginas } from "./comum";
import { alternarFalta, dataExtensa, aplicarRegistros, definirMarca, horaCurta, marcaDe, marcasIniciais, registrosDaChamada, resumoDaChamada, type Marca, type Marcas } from "./regras";

interface Aluno { matriculaId: number; nome: string }
const ROTULO = { Presente: "Presente", Falta: "Falta", Atraso: "Atraso" } as const;

/** Chamada: todos presentes por padrão; toca só nas faltas; confirma uma vez. */
export function Chamada({ aulaId, turmaId, data, turmaNome, disciplina }: { aulaId: number; turmaId: number; data: string; turmaNome?: string; disciplina?: string }) {
  const carregar = async (s: AbortSignal) => {
    const [aulas, alunos] = await Promise.all([
      listarAulas({ de: data, ate: data, turmaId }, s),
      todasAsPaginas((p) => listarEnturmados(turmaId, p, "", s)),
    ]);
    const aula = (aulas.items ?? []).find((a) => a.id === aulaId);
    const presencas = aula?.chamadaFeita ? await todasAsPaginas((p) => obterChamada(aulaId, p, s)) : [];
    return { aula, presencas, alunos: alunos.filter((a) => !a.fim).map((a): Aluno => ({ matriculaId: a.matriculaId!, nome: a.nome ?? "" })) };
  };
  const { dados, erro, recarregar } = useCarga(async (s) => {
    try { return await lerComCache(`chamada:${aulaId}`, () => carregar(s)); } catch (e) {
      // sem rede e sem esta chamada em cache: monta com a aula do dia e os alunos do delta (se já foram baixados)
      if (e instanceof ErroApi && e.semConexao) {
        const aula = ((await aulasDoDiaEmCache<Aula>(data)) ?? []).find((a) => a.id === aulaId);
        const alunos = await cacheDeAlunos(turmaId);
        if (aula && alunos.length) return { aula, presencas: [] as Presenca[], alunos: alunos.map((a): Aluno => ({ matriculaId: a.matriculaId, nome: a.nome })) };
      }
      throw e;
    }
  }, [aulaId, turmaId, data]);

  if (erro || !dados) return <View style={{ padding: espaco.lg }}><Estado erro={erro} carregando rotulo="Carregando a lista de alunos" onTentar={recarregar} /></View>;
  if (!dados.aula) return <View style={{ padding: espaco.lg }}><EstadoErro titulo="Aula não encontrada" mensagem="Essa aula não está mais na sua lista." onTentar={recarregar} /></View>;
  return <Lancamento aula={dados.aula} alunos={dados.alunos} presencas={dados.presencas} turmaNome={turmaNome} disciplina={disciplina} />;
}

function Lancamento({ aula, alunos, presencas, turmaNome, disciplina }: { aula: Aula; alunos: Aluno[]; presencas: Presenca[]; turmaNome?: string; disciplina?: string }) {
  const t = useTema();
  const r = useRouter();
  const toast = useToast();
  const ins = useSafeAreaInsets();
  const online = useOnline();
  const feita = !!aula.chamadaFeita;
  // o que já foi lançado neste aparelho e ainda não foi confirmado tem prioridade sobre o dado do servidor
  const naFila = lancamentosPorAlvo(chaveDoAlvo.chamada(aula.id!))[0];
  const conteudoNaFila = lancamentosPorAlvo(chaveDoAlvo.conteudo(aula.id!))[0];
  const [marcas, setMarcas] = useState<Marcas>(() => aplicarRegistros(marcasIniciais(alunos.map((a) => a.matriculaId), presencas, feita), naFila?.corpo.registros));
  const [aberto, setAberto] = useState<number | null>(null);
  const [conteudo, setConteudo] = useState(conteudoNaFila?.corpo.conteudo ?? aula.conteudo ?? "");
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const res = resumoDaChamada(marcas);

  const confirmar = async () => {
    setOcupado(true); setErro(null);
    try {
      const quando = `${(aula.data ?? "").split("-").reverse().slice(0, 2).join("/")} · ${horaCurta(aula.horario)}`;
      const rota = `/professor/aula/${aula.id}?turmaId=${aula.turmaId}&data=${aula.data ?? ""}`;
      const r1 = await registrar({
        tipo: "Chamada", alvo: chaveDoAlvo.chamada(aula.id!), rota,
        rotulo: `${feita ? "Correção da chamada" : "Chamada"} · ${turmaNome || "Turma"} · ${quando}`, detalhe: `${res.presentes} ${res.presentes === 1 ? "presente" : "presentes"} · ${res.faltas} ${res.faltas === 1 ? "falta" : "faltas"}`,
        corpo: { aulaId: aula.id!, registros: registrosDaChamada(marcas), motivo: feita && motivo.trim() ? motivo.trim() : null },
      });
      // o servidor exige texto no conteúdo; apagar o conteúdo envia vazio
      if (conteudo.trim() !== (aula.conteudo ?? "").trim() || conteudoNaFila)
        await registrar({ tipo: "Conteudo", alvo: chaveDoAlvo.conteudo(aula.id!), rota, rotulo: `Conteúdo da aula · ${turmaNome || "Turma"} · ${quando}`, corpo: { aulaId: aula.id!, conteudo: conteudo.trim(), horario: aula.horario } });
      toast(r1.onde === "servidor" ? (feita ? "Chamada corrigida." : "Chamada confirmada.") : "Chamada salva. O envio ao servidor segue em segundo plano.", "sucesso");
      r.back();
    } catch (e) { setErro(erroDeEscrita(e)); } finally { setOcupado(false); }
  };

  return (
    <View style={{ flex: 1 }}>
      <FlatList
        data={alunos}
        keyExtractor={(a) => String(a.matriculaId)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: espaco.lg, gap: espaco.sm }}
        extraData={[marcas, aberto]}
        ListHeaderComponent={
          <View style={{ gap: espaco.sm, paddingBottom: espaco.md }}>
            <Texto variante="titulo">{[turmaNome, disciplina].filter(Boolean).join(" · ") || "Chamada"}</Texto>
            <Texto cor="textoSuave">{dataExtensa(aula.data)} · {horaCurta(aula.horario)} · {feita ? "Chamada já feita: toque para corrigir." : "Todos começam presentes. Toque em quem faltou."}</Texto>
            <AvisoSemRede />
          </View>
        }
        ListEmptyComponent={<Superficie><Texto variante="corpoForte">Esta turma não tem alunos matriculados.</Texto></Superficie>}
        renderItem={({ item }) => (
          <Linha nome={item.nome} marca={marcaDe(marcas, item.matriculaId)} aberto={aberto === item.matriculaId}
            onFalta={() => setMarcas((m) => alternarFalta(m, item.matriculaId))}
            onMais={() => setAberto((x) => (x === item.matriculaId ? null : item.matriculaId))}
            onMudar={(p) => setMarcas((m) => definirMarca(m, item.matriculaId, p))} />
        )}
        ListFooterComponent={
          <View style={{ gap: espaco.md, paddingTop: espaco.lg }}>
            <Campo rotulo="Conteúdo e atividade da aula" value={conteudo} onChangeText={setConteudo} multiline maxLength={500}
              ajuda="Opcional e curto. Fica no diário de classe." />
            {feita ? <Campo rotulo="Motivo da correção" value={motivo} onChangeText={setMotivo} ajuda="Opcional. Fica registrado junto com a mudança." /> : null}
          </View>
        }
      />
      <View style={{ backgroundColor: t.superficie }}>
        {erro ? <View style={{ padding: espaco.md }}><EstadoErro titulo="Não foi possível confirmar" mensagem={erro} onTentar={() => void confirmar()} /></View> : null}
        <Rodape>
          <View accessibilityLiveRegion="polite" accessibilityLabel={`${res.presentes} presentes, ${res.faltas} faltas, ${res.atrasos} atrasos`}>
            <Texto variante="corpoForte">{res.presentes} {res.presentes === 1 ? "presente" : "presentes"} · {res.faltas} {res.faltas === 1 ? "falta" : "faltas"}</Texto>
            {res.atrasos ? <Texto variante="legenda" cor="textoSuave">{res.atrasos} {res.atrasos === 1 ? "atraso" : "atrasos"}</Texto> : null}
          </View>
          <Botao rotulo={feita ? "Salvar correção" : "Confirmar chamada"} onPress={() => void confirmar()} carregando={ocupado} desabilitado={(!online && !banco.persistente) || alunos.length === 0} />
        </Rodape>
        <View style={{ height: ins.bottom }} />
      </View>
    </View>
  );
}

const Linha = memo(function Linha({ nome, marca, aberto, onFalta, onMais, onMudar }: {
  nome: string; marca: Marca; aberto: boolean; onFalta: () => void; onMais: () => void; onMudar: (p: Partial<Marca>) => void;
}) {
  const t = useTema();
  const falta = marca.situacao === "Falta";
  const fundo = falta ? t.erroSuave : t.superficie;
  return (
    <View style={{ backgroundColor: fundo, borderWidth: 1, borderColor: falta ? t.erro : t.borda, borderRadius: raio.md, overflow: "hidden" }}>
      <View style={{ flexDirection: "row", alignItems: "stretch" }}>
        <Pressable onPress={onFalta} accessibilityRole="button" accessibilityLabel={`${nome}: ${ROTULO[marca.situacao]}. Toque para ${falta ? "marcar presente" : "marcar falta"}`}
          style={(s: EstadoPressable) => [{ flex: 1, minHeight: 56, flexDirection: "row", alignItems: "center", gap: espaco.md, paddingHorizontal: espaco.lg }, s.pressed && { opacity: 0.7 }, s.focused && anelFoco(t)]}>
          <View style={{ flex: 1 }}><Texto variante="corpoForte" numberOfLines={2}>{nome}</Texto></View>
          <Texto variante="rotulo" cor={falta ? "erro" : marca.situacao === "Atraso" ? "aviso" : "textoSuave"}>{ROTULO[marca.situacao]}</Texto>
        </Pressable>
        <Pressable onPress={onMais} accessibilityRole="button" accessibilityState={{ expanded: aberto }} accessibilityLabel={`Atraso ou justificativa de ${nome}`}
          style={(s: EstadoPressable) => [{ minWidth: 56, alignItems: "center", justifyContent: "center", borderLeftWidth: 1, borderColor: falta ? t.erro : t.borda }, s.pressed && { opacity: 0.7 }, s.focused && anelFoco(t)]}>
          <Texto variante="rotulo" cor="principalTexto">{aberto ? "Fechar" : "Mais"}</Texto>
        </Pressable>
      </View>
      {aberto ? (
        <View style={{ gap: espaco.md, padding: espaco.lg, borderTopWidth: 1, borderColor: t.borda, backgroundColor: t.superficie }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
            {(["Presente", "Atraso", "Falta"] as const).map((s) => (
              <Botao key={s} rotulo={ROTULO[s]} variante={marca.situacao === s ? "primario" : "secundario"} onPress={() => onMudar({ situacao: s, justificativa: s === "Presente" ? "" : marca.justificativa })} />
            ))}
          </View>
          {marca.situacao !== "Presente" ? <Campo rotulo="Justificativa" value={marca.justificativa} onChangeText={(v) => onMudar({ justificativa: v })} maxLength={200} ajuda="Opcional." /> : null}
        </View>
      ) : null}
    </View>
  );
});
