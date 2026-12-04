import { useState } from "react";
import { Pressable, View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { aulasDoDia, criarAula, type Aula } from "@/api/professor";
import { listarDisciplinas } from "@/api/pendente/turmaDisciplinas";
import { obterTurma } from "@/api/secretaria";
import { lerComCache } from "@/offline/motor";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, Campo, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto } from "@/ui";
import { anelFoco, type EstadoPressable } from "@/ui/estado";
import { Escolha, Estado, buscaTurmas, useCarga, type Opcao } from "@/secretaria/comum";
import { AvisoSemRede } from "./comum";
import { horaCurta, isoLocal, lerHorario, proximaAula } from "./regras";

export const irParaChamada = (r: ReturnType<typeof useRouter>, a: Aula, turmaNome?: string) =>
  r.push(`/professor/aula/${a.id}?turmaId=${a.turmaId}&data=${a.data ?? ""}${turmaNome && turmaNome !== "Turma" ? `&nome=${encodeURIComponent(turmaNome)}` : ""}` as Href);

/** Nomes de turma por id (uma busca por turma distinta). Nome ausente = sem nome, nunca inventado. */
export function useNomesDeTurma(aulas: readonly Aula[] | null) {
  const ids = [...new Set((aulas ?? []).map((a) => a.turmaId!).filter(Boolean))];
  const { dados } = useCarga(async (s) => {
    const m: Record<number, string> = {};
    await Promise.all(ids.map(async (id) => { try { m[id] = (await lerComCache(`turma:${id}`, () => obterTurma(id, s))).nomeExibido ?? ""; } catch { /* nome fica vazio; a tela segue */ } }));
    return m;
  }, [ids.join(",")]);
  return (id?: number) => (id ? dados?.[id] : undefined) || "Turma";
}

export function Hoje() {
  const t = useTema();
  const r = useRouter();
  const hoje = isoLocal(new Date());
  const [nova, setNova] = useState(false);
  const { dados, erro, recarregar } = useCarga((s) => lerComCache(`hoje:${hoje}`, () => aulasDoDia(hoje, s)), [hoje]);
  const nomeDa = useNomesDeTurma(dados);
  const prox = dados ? proximaAula(dados, new Date()) : null;
  const ordenadas = [...(dados ?? [])].sort((a, b) => horaCurta(a.horario).localeCompare(horaCurta(b.horario)));
  const resto = ordenadas.filter((a) => a.id !== prox?.id);
  const data = new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Tela>
      <View style={{ gap: espaco.xs }}>
        <Texto variante="titulo">Hoje</Texto>
        <Texto cor="textoSuave">{data}</Texto>
      </View>
      <AvisoSemRede />
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando as aulas de hoje" />
      {dados && !erro ? (
        dados.length === 0 ? (
          <Superficie>
            <EstadoVazio titulo="Sem aula hoje" descricao="Quando houver aula, ela aparece aqui. Se deu aula e ela não está na lista, registre agora." acao={{ rotulo: "Registrar uma aula", onPress: () => setNova(true) }} />
          </Superficie>
        ) : (
          <>
            {prox ? (
              <Superficie tom="suave">
                <View style={{ gap: espaco.md }}>
                  <Texto variante="legenda" cor="textoSuave">{horaCurta(prox.horario)} · próxima chamada</Texto>
                  <Texto variante="subtitulo">{nomeDa(prox.turmaId)}</Texto>
                  <Botao rotulo="Fazer a chamada" onPress={() => irParaChamada(r, prox, nomeDa(prox.turmaId))} />
                </View>
              </Superficie>
            ) : (
              <Superficie><Texto variante="corpoForte">Todas as chamadas de hoje foram feitas.</Texto></Superficie>
            )}
            {resto.length > 0 ? (
              <View style={{ gap: espaco.sm }}>
                <Texto variante="rotulo" cor="textoSuave">Outras aulas de hoje</Texto>
                <Superficie semPadding>
                  {resto.map((a, i) => (
                    <Pressable key={a.id} onPress={() => irParaChamada(r, a, nomeDa(a.turmaId))} accessibilityRole="button"
                      accessibilityLabel={`${horaCurta(a.horario)}, ${nomeDa(a.turmaId)}, ${a.chamadaFeita ? "chamada feita" : "sem chamada"}`}
                      style={(s: EstadoPressable) => [{ flexDirection: "row", alignItems: "center", gap: espaco.md, minHeight: 56, paddingHorizontal: espaco.lg, borderTopWidth: i ? 1 : 0, borderColor: t.borda, borderRadius: raio.md }, s.hovered && { backgroundColor: t.superficieAlt }, s.focused && anelFoco(t)]}>
                      <Texto cor="textoSuave">{horaCurta(a.horario)}</Texto>
                      <View style={{ flex: 1 }}><Texto variante="corpoForte">{nomeDa(a.turmaId)}</Texto></View>
                      <Texto variante="rotulo" cor={a.chamadaFeita ? "sucesso" : "textoSuave"}>{a.chamadaFeita ? "Chamada feita" : "Sem chamada"}</Texto>
                    </Pressable>
                  ))}
                </Superficie>
              </View>
            ) : null}
            <Botao rotulo="Registrar outra aula" variante="secundario" onPress={() => setNova(true)} />
          </>
        )
      ) : null}
      <NovaAula aberto={nova} hoje={hoje} onFechar={() => setNova(false)} onCriada={(a) => { setNova(false); irParaChamada(r, a); }} />
    </Tela>
  );
}

const buscaDisciplinas = async (page: number, q: string) =>
  ((await listarDisciplinas(q, page)).items ?? []).map((d) => ({ id: d.id!, name: d.nome ?? "" }));

function NovaAula({ aberto, hoje, onFechar, onCriada }: { aberto: boolean; hoje: string; onFechar: () => void; onCriada: (a: Aula) => void }) {
  const [turma, setTurma] = useState<Opcao>(null);
  const [disc, setDisc] = useState<Opcao>(null);
  const [hora, setHora] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const h = lerHorario(hora);
  const pronto = !!turma && !!disc && !!h;
  const criar = async () => {
    if (!pronto) return;
    setOcupado(true); setErro(null);
    try { onCriada(await criarAula({ turmaId: turma.id as number, disciplinaId: disc.id as number, data: hoje, horario: `${h}:00` })); }
    catch (e) { setErro(e instanceof ErroApi && e.status === 404 && /disciplinas/.test(e.message) ? "A lista de disciplinas ainda não está disponível." : mensagemDeErro(e)); }
    finally { setOcupado(false); }
  };
  return (
    <Dialogo aberto={aberto} titulo="Registrar aula de hoje" onFechar={onFechar}
      acoes={<><Botao rotulo="Cancelar" variante="fantasma" onPress={onFechar} /><Botao rotulo="Criar e fazer a chamada" onPress={() => void criar()} carregando={ocupado} desabilitado={!pronto} /></>}>
      <View style={{ gap: espaco.md }}>
        <Escolha rotulo="Turma" obrigatorio valor={turma} onChange={setTurma} buscar={buscaTurmas()} />
        <Escolha rotulo="Disciplina" obrigatorio valor={disc} onChange={setDisc} buscar={buscaDisciplinas} />
        <Campo rotulo="Horário" obrigatorio value={hora} onChangeText={setHora} placeholder="07:30" keyboardType="numbers-and-punctuation" erro={hora && !h ? "Use o formato 07:30." : null} />
        {erro ? <EstadoErro mensagem={erro} /> : null}
      </View>
    </Dialogo>
  );
}
