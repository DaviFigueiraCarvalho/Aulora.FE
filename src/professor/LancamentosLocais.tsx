import { useState } from "react";
import { View } from "react-native";
import { useRouter, type Href } from "expo-router";
import { descartar, lancarDeNovo, reenviar, sincronizar } from "@/offline/motor";
import { classificarRejeicao, podeReenviar, ROTULO_CATEGORIA, type ItemFila } from "@/offline/regras";
import { useSync } from "@/offline/useSync";
import { espaco, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, ConfirmDialog, EstadoVazio, Superficie, Texto, useToast } from "@/ui";

const TIPO = { Chamada: "Chamada", Nota: "Nota", Conteudo: "Conteúdo da aula" } as const;

/** Tudo o que o professor lançou e ainda não está confirmado no servidor. Nada some sem uma ação dele. */
export function LancamentosLocais() {
  const s = useSync();
  const r = useRouter();
  const toast = useToast();
  const [descartando, setDescartando] = useState<ItemFila | null>(null);
  const itens = [...s.itens].sort((a, b) => ordem(a) - ordem(b) || b.clientUpdatedAtUtc.localeCompare(a.clientUpdatedAtUtc));
  if (!s.ativo) return null;
  const falha = async (f: () => Promise<void>) => { try { await f(); } catch { toast("Não foi possível salvar a mudança neste aparelho.", "erro"); } };
  return (
    <View style={{ gap: espaco.sm }}>
      <View style={{ gap: espaco.xs }}>
        <Texto variante="subtitulo">Lançamentos no aparelho</Texto>
        <Texto cor="textoSuave">O que você lançou e ainda não foi confirmado pelo servidor.</Texto>
      </View>
      {itens.length === 0 ? (
        <Superficie><EstadoVazio titulo="Tudo enviado" descricao="Nenhum lançamento está esperando envio." /></Superficie>
      ) : itens.map((i) => (
        <Cartao key={i.id} item={i} sincronizando={s.sincronizando}
          aoCorrigir={() => r.push(i.rota as Href)}
          aoReenviar={() => void falha(() => reenviar(i.id))}
          aoLancar={() => void falha(() => lancarDeNovo(i.id))}
          aoDescartar={() => setDescartando(i)}
          aoEntendi={() => void falha(() => descartar(i.id))} />
      ))}
      {itens.some((i) => i.estado === "pendente") ? <Botao rotulo="Enviar agora" variante="secundario" carregando={s.sincronizando} onPress={() => void sincronizar()} /> : null}
      <ConfirmDialog aberto={!!descartando} titulo="Descartar este lançamento?" rotuloConfirmar="Descartar"
        mensagem={`${descartando?.rotulo ?? ""}. O que você lançou aqui será apagado do aparelho e não chega ao servidor. Isso não pode ser desfeito.`}
        onCancelar={() => setDescartando(null)}
        onConfirmar={() => { const i = descartando; setDescartando(null); if (i) void falha(() => descartar(i.id)); }} />
    </View>
  );
}
const ordem = (i: ItemFila) => (i.estado === "rejeitado" ? 0 : i.estado === "conflito" ? 1 : 2);

function Cartao({ item, sincronizando, aoCorrigir, aoReenviar, aoLancar, aoDescartar, aoEntendi }: {
  item: ItemFila; sincronizando: boolean; aoCorrigir: () => void; aoReenviar: () => void; aoLancar: () => void; aoDescartar: () => void; aoEntendi: () => void;
}) {
  const t = useTema();
  const rej = item.estado === "rejeitado";
  const conf = item.estado === "conflito";
  const cat = rej ? classificarRejeicao(item.motivo) : null;
  const status = rej ? `Não aceito · ${ROTULO_CATEGORIA[cat!]}` : conf ? "Conflito" : item.estado === "enviado" || sincronizando ? "Enviando" : item.tentativas > 0 ? "Aguardando nova tentativa" : "Aguardando envio";
  const quando = new Date(item.clientUpdatedAtUtc).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  return (
    <View accessibilityLabel={`${TIPO[item.tipo]}: ${item.rotulo}. ${status}`}
      style={{ gap: espaco.md, padding: espaco.lg, borderRadius: raio.md, borderWidth: rej || conf ? 2 : 1, borderColor: rej ? t.erro : conf ? t.aviso : t.borda, backgroundColor: rej ? t.erroSuave : conf ? t.avisoSuave : t.superficie }}>
      <View style={{ gap: espaco.xs }}>
        <Texto variante="legenda" cor={rej ? "erro" : "textoSuave"}>{status}</Texto>
        <Texto variante="corpoForte">{item.rotulo}</Texto>
        {item.detalhe ? <Texto cor="textoSuave">{item.detalhe}</Texto> : null}
        {!item.remoto ? <Texto variante="legenda" cor="textoSuave">Lançado em {quando}</Texto> : null}
      </View>
      {item.motivo && (rej || conf) ? <Texto>{item.motivo}</Texto> : item.motivo ? <Texto variante="legenda" cor="textoSuave">Última tentativa: {item.motivo}</Texto> : null}
      {rej ? <Texto variante="legenda" cor="textoSuave">{explicacao(cat!)}</Texto> : null}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
        {rej && podeReenviar(cat!) ? <Botao rotulo="Tentar de novo" onPress={aoReenviar} /> : null}
        {rej ? <Botao rotulo="Corrigir" variante={podeReenviar(cat!) ? "secundario" : "primario"} onPress={aoCorrigir} /> : null}
        {conf && !item.remoto ? <><Botao rotulo="Lançar de novo" onPress={aoLancar} /><Botao rotulo="Manter o do servidor" variante="secundario" onPress={aoEntendi} /></> : null}
        {conf && item.remoto ? <Botao rotulo="Entendi" variante="secundario" onPress={aoEntendi} /> : null}
        {rej ? <Botao rotulo="Descartar" variante="destrutivo" onPress={aoDescartar} /> : null}
        {!rej && !conf ? <Botao rotulo="Descartar" variante="fantasma" onPress={aoDescartar} /> : null}
      </View>
    </View>
  );
}

function explicacao(c: ReturnType<typeof classificarRejeicao>): string {
  switch (c) {
    case "periodo-fechado": return "O período foi fechado. Peça à coordenação ou à direção para reabrir; depois toque em Tentar de novo.";
    case "sem-permissao": return "Você não está vinculado a esta turma e disciplina. Fale com a secretaria; depois toque em Tentar de novo.";
    case "relogio": return "A data e a hora do aparelho estão erradas. Acerte nas configurações do aparelho e toque em Tentar de novo.";
    default: return "Confira o que foi lançado, corrija e salve de novo. Ou descarte, se não for mais necessário.";
  }
}
