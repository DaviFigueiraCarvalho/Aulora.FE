import { setStringAsync } from "expo-clipboard";
import { useState } from "react";
import { View } from "react-native";
import { minhasFaturas, minhaAssinatura, type Fatura } from "@/api/gestao";
import { useConfig } from "@/config/ConfigProvider";
import { Estado, Dado, Linha, Lista, Paginador, useCarga } from "@/secretaria/comum";
import { espaco } from "@/theme/tokens";
import { Botao, EstadoVazio, Superficie, Tela, Texto, useToast } from "@/ui";
import { ROTULO_SITUACAO_ASSINATURA, avisoDaAssinatura, dataBr, reais } from "./regras";

function Pix({ codigo }: { codigo: string }) {
  const toast = useToast();
  return (
    <View style={{ gap: espaco.xs }}>
      <Texto variante="legenda" cor="textoSuave">Pix copia e cola</Texto>
      <Texto selectable variante="legenda" numberOfLines={3}>{codigo}</Texto>
      <Linha><Botao rotulo="Copiar código Pix" icone="content-copy" variante="secundario" onPress={() => void setStringAsync(codigo).then(() => toast("Código copiado.", "sucesso"))} /></Linha>
    </View>
  );
}
const situacaoFatura = (f: Fatura) => (f.atrasada ? "Atrasada" : f.situacao === "Paga" ? "Paga" : f.situacao === "Cancelada" ? "Cancelada" : "Em aberto");

/** Direção: plano, situação, vencimento e faturas, como o servidor informa. Quem administra a plataforma usa o Aulora.Admin. */
export function Assinatura() {
  const carencia = useConfig<number>("cobranca.carencia_dias");
  const [pagina, setPagina] = useState(1);
  const a = useCarga((s) => minhaAssinatura(s), []);
  const f = useCarga((s) => minhasFaturas(pagina, s), [pagina]);
  const semAssinatura = a.erro && a.erro.startsWith("Não encontramos");
  const aviso = a.dados ? avisoDaAssinatura(a.dados, carencia) : null;
  const itens = f.dados?.items ?? [];
  const aberta = itens.find((x) => x.situacao === "Aberta" && x.pixCopiaECola);
  return (
    <Tela>
      <Texto variante="titulo">Minha assinatura</Texto>
      {semAssinatura ? <EstadoVazio titulo="Sua escola ainda não tem assinatura" descricao="Fale com o suporte do Aulora para ativar o plano." /> : <Estado erro={a.erro} carregando={a.dados === null} onTentar={a.recarregar} rotulo="Carregando a assinatura" />}
      {a.dados && aviso ? (
        <>
          {aviso.tom !== "ok" ? (
            <Superficie tom="alt" accessibilityRole="alert">
              <Texto variante="subtitulo" cor={aviso.tom === "erro" ? "erro" : "aviso"}>{aviso.titulo}</Texto>
              <Texto>{aviso.texto}</Texto>
            </Superficie>
          ) : null}
          <Superficie>
            <View style={{ gap: espaco.lg }}>
              <Linha>
                <Dado rotulo="Plano" valor={a.dados.plano} />
                <Dado rotulo="Situação" valor={ROTULO_SITUACAO_ASSINATURA[a.dados.situacao ?? ""] ?? a.dados.situacao} />
                <Dado rotulo="Valor mensal" valor={reais(a.dados.valorCentavos)} />
                <Dado rotulo="Vence todo dia" valor={a.dados.diaVencimento ? String(a.dados.diaVencimento) : null} />
              </Linha>
              {a.dados.emailCobranca ? <Dado rotulo="Cobranças enviadas para" valor={a.dados.emailCobranca} /> : null}
            </View>
          </Superficie>
          {aviso.tom === "ok" ? <Texto cor="sucesso">{aviso.titulo}. {aviso.texto}</Texto> : null}
        </>
      ) : null}
      {aberta ? <Superficie tom="suave"><Texto variante="subtitulo">Fatura em aberto: {reais(aberta.valorCentavos)}</Texto><Texto cor="textoSuave">Vence em {dataBr(aberta.vencimento)}</Texto><Pix codigo={aberta.pixCopiaECola!} /></Superficie> : null}
      <Texto variante="subtitulo">Faturas</Texto>
      <Estado erro={f.erro} carregando={f.dados === null} onTentar={f.recarregar} rotulo="Carregando faturas" />
      {f.dados && !f.erro ? (itens.length === 0 ? <EstadoVazio titulo="Nenhuma fatura ainda" /> : (
        <>
          <Lista linhas={itens} chave={(x) => x.id!} rotuloLinha={() => ""}
            colunas={[
              { titulo: "Competência", celula: (x) => <Texto>{x.competencia}</Texto> },
              { titulo: "Vencimento", celula: (x) => <Texto>{dataBr(x.vencimento)}</Texto> },
              { titulo: "Valor", celula: (x) => <Texto>{reais(x.valorCentavos)}</Texto> },
              { titulo: "Situação", celula: (x) => <Texto cor={x.atrasada ? "erro" : "texto"}>{situacaoFatura(x)}</Texto> },
            ]}
            cartao={(x) => (<><Texto variante="corpoForte">{x.competencia} · {reais(x.valorCentavos)}</Texto><Texto cor={x.atrasada ? "erro" : "textoSuave"}>Vence em {dataBr(x.vencimento)} · {situacaoFatura(x)}</Texto></>)} />
          <Paginador pagina={pagina} tamanho={f.dados.pageSize ?? 12} total={f.dados.total ?? itens.length} onMudar={setPagina} />
        </>
      )) : null}
    </Tela>
  );
}
