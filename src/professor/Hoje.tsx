import { useState } from "react";
import { View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { aulasDoDia, criarAula, type Aula } from "@/api/professor";
import { listarDisciplinas } from "@/api/pendente/turmaDisciplinas";
import { obterTurma } from "@/api/secretaria";
import { lerComCache } from "@/offline/motor";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoErro, EstadoVazio, Superficie, Tela, Texto } from "@/ui";
import { Escolha, Estado, buscaTurmas, useCarga, type Opcao } from "@/secretaria/comum";
import { AvisoSemRede } from "./comum";
import { horaCurta, isoLocal, lerHorario, proximaAula } from "./regras";

export const irParaChamada = (r: ReturnType<typeof useRouter>, a: Aula, turmaNome?: string, disciplina?: string) =>
  r.push(`/professor/aula/${a.id}?turmaId=${a.turmaId}&data=${a.data ?? ""}${turmaNome && turmaNome !== "Turma" ? `&nome=${encodeURIComponent(turmaNome)}` : ""}${disciplina ? `&disc=${encodeURIComponent(disciplina)}` : ""}` as Href);

/** Nomes de disciplina por id, de uma lista cacheada (sem rota de detalhe). Ausente = undefined, nunca inventado. */
export function useNomesDeDisciplina(aulas: readonly Aula[] | null) {
  const { dados } = useCarga(async (s) => {
    const todas = await lerComCache("disciplinas:todas", async () => {
      const m: [number, string][] = [];
      for (let p = 1; p <= 10; p++) {
        const it = (await listarDisciplinas("", p, s)).items ?? [];
        m.push(...it.map((d): [number, string] => [d.id!, d.nome ?? ""]));
        if (it.length < 20) break;
      }
      return m;
    });
    return Object.fromEntries(todas) as Record<number, string>;
  }, [aulas?.length ?? 0]);
  return (id?: number) => (id ? dados?.[id] : undefined) || undefined;
}

/** Uma aula do dia: turma e disciplina em destaque, estado em texto, duas ações diretas (chamada e notas). */
function LinhaAula({ aula, destaque, turma, disciplina, aoChamada, aoNotas }: { aula: Aula; destaque: boolean; turma: string; disciplina?: string; aoChamada: () => void; aoNotas: () => void }) {
  const quem = `${turma}${disciplina ? `, ${disciplina}` : ""}`;
  return (
    <Superficie tom={destaque ? "suave" : "base"}>
      <View style={{ gap: espaco.md }}>
        <View style={{ flexDirection: "row", alignItems: "baseline", gap: espaco.md }}>
          <Texto variante="subtitulo">{horaCurta(aula.horario)}</Texto>
          <View style={{ flex: 1 }}>
            <Texto variante="corpoForte" numberOfLines={2}>{turma}{disciplina ? ` · ${disciplina}` : ""}</Texto>
            <Texto variante="legenda" cor={aula.chamadaFeita ? "sucesso" : "textoSuave"}>{aula.chamadaFeita ? "Chamada feita" : destaque ? "Próxima chamada" : "Sem chamada"}</Texto>
          </View>
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.md }}>
          <Botao rotulo={aula.chamadaFeita ? "Corrigir chamada" : "Fazer a chamada"} variante={aula.chamadaFeita ? "secundario" : "primario"} onPress={aoChamada} descricao={`${aula.chamadaFeita ? "Corrigir" : "Fazer"} a chamada de ${quem}`} />
          <Botao rotulo="Lançar notas" variante="secundario" onPress={aoNotas} descricao={`Lançar notas de ${quem}`} />
        </View>
      </View>
    </Superficie>
  );
}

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
  const r = useRouter();
  const hoje = isoLocal(new Date());
  const [nova, setNova] = useState(false);
  const { dados, erro, recarregar } = useCarga((s) => lerComCache(`hoje:${hoje}`, () => aulasDoDia(hoje, s)), [hoje]);
  const nomeDa = useNomesDeTurma(dados);
  const prox = dados ? proximaAula(dados, new Date()) : null;
  const ordenadas = [...(dados ?? [])].sort((a, b) => horaCurta(a.horario).localeCompare(horaCurta(b.horario)));
  const nomeDisc = useNomesDeDisciplina(dados);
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
            <View style={{ gap: espaco.md }}>
              {ordenadas.map((a) => (
                <LinhaAula key={a.id} aula={a} destaque={a.id === prox?.id} turma={nomeDa(a.turmaId)} disciplina={nomeDisc(a.disciplinaId)}
                  aoChamada={() => irParaChamada(r, a, nomeDa(a.turmaId), nomeDisc(a.disciplinaId))}
                  aoNotas={() => r.push(`/professor/turma/${a.turmaId}?disciplinaId=${a.disciplinaId}&disc=${encodeURIComponent(nomeDisc(a.disciplinaId) ?? "")}` as Href)} />
              ))}
            </View>
            {!prox ? <Texto cor="textoSuave">Todas as chamadas de hoje foram feitas.</Texto> : null}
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
