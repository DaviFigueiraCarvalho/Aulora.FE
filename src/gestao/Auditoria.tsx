import { useState } from "react";
import { View } from "react-native";
import { listarAuditoria, type RegistroAuditoria } from "@/api/gestao";
import { Estado, Linha, Lista, Paginador, useCarga, useDebounce } from "@/secretaria/comum";
import { dataBrParaIso, mascaraData } from "@/secretaria/regras";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { Botao, Campo, Dialogo, EstadoVazio, Tela, Texto } from "@/ui";

const quando = (iso?: string | null) => (iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "");
const curto = (s?: string | null) => (s && s.length > 1200 ? `${s.slice(0, 1200)}…` : s ?? "");

/** Direção: consulta de auditoria, paginada e filtrável. Antes/depois só abrem sob demanda. */
export function Auditoria() {
  useTelaSensivel();
  const [pagina, setPagina] = useState(1);
  const [f, setF] = useState({ q: "", entidade: "", acao: "", de: "", ate: "" });
  const [aberto, setAberto] = useState<RegistroAuditoria | null>(null);
  const [filtros, setFiltros] = useState(false);
  const d = useDebounce(f);
  const de = d.de.length === 10 ? dataBrParaIso(d.de) : null;
  const ate = d.ate.length === 10 ? dataBrParaIso(d.ate) : null;
  const dataRuim = (v: string, iso: string | null) => (v.length === 10 && !iso ? "Data inválida." : undefined);
  const set = (k: keyof typeof f) => (v: string) => { setF((x) => ({ ...x, [k]: v })); setPagina(1); };
  const { dados, erro, recarregar } = useCarga((s) => listarAuditoria({ q: d.q.trim() || undefined, entidade: d.entidade.trim() || undefined, acao: d.acao.trim() || undefined, de: de ?? undefined, ate: ate ?? undefined, page: pagina }, s), [d.q, d.entidade, d.acao, de, ate, pagina]);
  const itens = dados?.items ?? [];
  return (
    <Tela larga>
      <Texto variante="titulo">Auditoria</Texto>
      <Linha gap={espaco.md}>
        <View style={{ flexGrow: 2, flexBasis: 220 }}><Campo rotulo="Buscar" value={f.q} onChangeText={set("q")} autoCapitalize="none" /></View>
        <Botao rotulo={filtros ? "Menos filtros" : "Filtros"} icone="filter-list" variante="fantasma" onPress={() => setFiltros((v) => !v)} />
      </Linha>
      {filtros ? <Linha gap={espaco.md}>
        <View style={{ flexGrow: 1, flexBasis: 140 }}><Campo rotulo="Entidade" ajuda="Ex.: User, Aluno" value={f.entidade} onChangeText={set("entidade")} autoCapitalize="none" /></View>
        <View style={{ flexGrow: 1, flexBasis: 140 }}><Campo rotulo="Ação" value={f.acao} onChangeText={set("acao")} autoCapitalize="none" /></View>
        <View style={{ flexGrow: 1, flexBasis: 120 }}><Campo rotulo="De" placeholder="dd/mm/aaaa" keyboardType="number-pad" value={f.de} onChangeText={(v) => set("de")(mascaraData(v))} erro={dataRuim(d.de, de)} /></View>
        <View style={{ flexGrow: 1, flexBasis: 120 }}><Campo rotulo="Até" placeholder="dd/mm/aaaa" keyboardType="number-pad" value={f.ate} onChangeText={(v) => set("ate")(mascaraData(v))} erro={dataRuim(d.ate, ate)} /></View>
      </Linha> : null}
      <Estado erro={erro} carregando={dados === null} onTentar={recarregar} rotulo="Carregando a auditoria" />
      {dados && !erro ? (itens.length === 0 ? <EstadoVazio titulo="Nenhum registro encontrado" descricao="Mude os filtros ou o período." /> : (
        <>
          <Lista linhas={itens} chave={(r) => r.id!} rotuloLinha={(r) => `Detalhes de ${r.acao}`} abrir={setAberto}
            colunas={[
              { titulo: "Quando", celula: (r) => <Texto>{quando(r.ocorridoEmUtc)}</Texto> },
              { titulo: "Quem", celula: (r) => <Texto>{r.usuarioNome || "Sistema"}</Texto> },
              { titulo: "Ação", flex: 2, celula: (r) => <Texto>{r.acao} · {r.entidade}{r.entidadeId ? ` ${r.entidadeId}` : ""}</Texto> },
              { titulo: "Motivo", flex: 2, celula: (r) => <Texto cor="textoSuave">{r.motivo}</Texto> },
            ]}
            cartao={(r) => (<><Texto variante="corpoForte">{r.acao} · {r.entidade}</Texto><Texto cor="textoSuave">{quando(r.ocorridoEmUtc)} · {r.usuarioNome || "Sistema"}</Texto>{r.motivo ? <Texto>{r.motivo}</Texto> : null}</>)} />
          <Paginador pagina={pagina} tamanho={dados.pageSize ?? 25} total={dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
      {aberto ? (
        <Dialogo aberto titulo={`${aberto.acao} · ${aberto.entidade}`} onFechar={() => setAberto(null)} acoes={<Botao rotulo="Fechar" variante="fantasma" onPress={() => setAberto(null)} />}>
          <View style={{ gap: espaco.md }}>
            <Texto cor="textoSuave">{quando(aberto.ocorridoEmUtc)} · {aberto.usuarioNome || "Sistema"}{aberto.origem ? ` · ${aberto.origem}` : ""}</Texto>
            {aberto.motivo ? <Texto>Motivo: {aberto.motivo}</Texto> : null}
            <Texto variante="rotulo">Antes</Texto><Texto selectable variante="legenda">{curto(aberto.antes) || "—"}</Texto>
            <Texto variante="rotulo">Depois</Texto><Texto selectable variante="legenda">{curto(aberto.depois) || "—"}</Texto>
          </View>
        </Dialogo>
      ) : null}
    </Tela>
  );
}
