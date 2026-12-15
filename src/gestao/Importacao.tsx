import { useState } from "react";
import { View } from "react-native";
import { mensagemDeErro } from "@/api/client";
import { exportarEscola, importarCsv, type ResultadoImportacao, type TipoImportacao } from "@/api/gestao";
import { podeFazer } from "@/auth/permissoes";
import { useUsuario } from "@/auth/sessao";
import { entregarArquivo } from "@/mapao/arquivo";
import { Escolha, Linha } from "@/secretaria/comum";
import { useTelaSensivel } from "@/seguranca/tela";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Botao, ConfirmDialog, Superficie, Tela, Texto, useToast } from "@/ui";
import { escolherCsv, type ArquivoEscolhido } from "./escolherArquivo";
import { ROTULO_IMPORTACAO, resumirImportacao, rotuloErroLinha } from "./regras";

const TIPOS = Object.keys(ROTULO_IMPORTACAO) as TipoImportacao[];
const POR_VEZ = 25;

function Resultado({ r }: { r: ResultadoImportacao }) {
  const t = useTema();
  const [ate, setAte] = useState(POR_VEZ);
  const s = resumirImportacao(r);
  const erros = r.erros ?? [];
  return (
    <Superficie tom={s.tom === "ok" ? "suave" : "alt"} accessibilityLiveRegion="polite">
      <View style={{ gap: espaco.md }}>
        <Texto variante="subtitulo" cor={s.tom === "ok" ? "sucesso" : "aviso"}>{s.titulo}</Texto>
        <Texto>{s.detalhe}</Texto>
        {erros.length ? (
          <View style={{ gap: 2 }}>
            <Texto variante="rotulo" cor="textoSuave">O que corrigir no arquivo</Texto>
            {erros.slice(0, ate).map((e, i) => (
              <View key={i} style={{ flexDirection: "row", gap: espaco.md, paddingVertical: espaco.xs, borderTopWidth: i ? 1 : 0, borderColor: t.borda }}>
                <View style={{ width: 80 }}><Texto variante="corpoForte">{rotuloErroLinha(e.linha)}</Texto></View>
                <View style={{ flex: 1 }}><Texto>{e.mensagem}</Texto></View>
              </View>
            ))}
            {erros.length > ate ? <Linha><Botao rotulo={`Mostrar mais (${erros.length - ate})`} variante="fantasma" onPress={() => setAte(ate + POR_VEZ)} /></Linha> : null}
          </View>
        ) : null}
      </View>
    </Superficie>
  );
}

/** Importação CSV em duas etapas (simular, depois confirmar) e exportação completa dos dados da escola. */
export function Importacao() {
  useTelaSensivel();
  const toast = useToast();
  const { funcoes } = useUsuario();
  const [tipo, setTipo] = useState<TipoImportacao>("Alunos");
  const [arq, setArq] = useState<ArquivoEscolhido | null>(null);
  const [r, setR] = useState<ResultadoImportacao | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<"simular" | "gravar" | "exportar" | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const podeExportar = podeFazer(funcoes, "Diretor") || podeFazer(funcoes, "TI");
  const info = ROTULO_IMPORTACAO[tipo]!;
  const resumo = r ? resumirImportacao(r) : null;

  async function escolher() {
    const a = await escolherCsv().catch(() => null);
    if (a) { setArq(a); setR(null); setErro(null); }
  }
  async function enviar(simular: boolean) {
    if (!arq || ocupado) return;
    setOcupado(simular ? "simular" : "gravar"); setErro(null); setConfirmar(false);
    try { setR(await importarCsv(tipo, arq.blob, arq.nome, simular)); if (!simular) toast("Importação concluída.", "sucesso"); }
    catch (e) { setErro(mensagemDeErro(e)); } finally { setOcupado(null); }
  }
  async function exportar() {
    setOcupado("exportar");
    try { await entregarArquivo("aulora-dados-da-escola.zip", await exportarEscola(), "application/zip"); }
    catch (e) { toast(mensagemDeErro(e), "erro"); } finally { setOcupado(null); }
  }

  return (
    <Tela>
      <Texto variante="titulo">Importação e exportação</Texto>
      <Superficie>
        <View style={{ gap: espaco.lg }}>
          <Texto variante="subtitulo">Importar de um arquivo CSV</Texto>
          <Linha><Escolha rotulo="O que importar" buscavel={false} valor={{ id: tipo, name: ROTULO_IMPORTACAO[tipo]!.rotulo }} buscar={async (p) => (p > 1 ? [] : TIPOS.map((x) => ({ id: x, name: ROTULO_IMPORTACAO[x]!.rotulo })))} onChange={(o) => { setTipo(o.id as TipoImportacao); setR(null); setErro(null); }} /></Linha>
          <Texto variante="legenda" cor="textoSuave">CSV em UTF-8, separado por vírgula, com os nomes das colunas na primeira linha. Colunas obrigatórias: {info.colunas}.</Texto>
          <Linha>
            <Botao rotulo={arq ? "Trocar arquivo" : "Escolher arquivo"} icone="upload-file" variante="secundario" onPress={() => void escolher()} />
            {arq ? <Texto>{arq.nome}</Texto> : null}
          </Linha>
          <Texto variante="legenda" cor="textoSuave">Primeiro simulamos: nada é gravado até você confirmar.</Texto>
          {erro ? <Texto cor="erro" accessibilityLiveRegion="polite">{erro}</Texto> : null}
          <Linha>
            <Botao rotulo="Simular importação" icone="play-arrow" carregando={ocupado === "simular"} desabilitado={!arq || !!ocupado} onPress={() => void enviar(true)} />
            {resumo?.podeConfirmar ? <Botao rotulo="Confirmar e gravar" icone="check" variante="secundario" carregando={ocupado === "gravar"} desabilitado={!!ocupado} onPress={() => (r?.erros?.length ? setConfirmar(true) : void enviar(false))} /> : null}
          </Linha>
        </View>
      </Superficie>
      {r ? <Resultado r={r} /> : null}
      {podeExportar ? (
        <Superficie>
          <View style={{ gap: espaco.md }}>
            <Texto variante="subtitulo">Exportar todos os dados</Texto>
            <Texto cor="textoSuave">Um arquivo .zip com um CSV por assunto. Inclui CPF e dados de menores: guarde em local seguro e não envie por mensagem.</Texto>
            <Linha><Botao rotulo="Exportar dados da escola" icone="file-download" variante="secundario" carregando={ocupado === "exportar"} desabilitado={!!ocupado} onPress={() => void exportar()} /></Linha>
          </View>
        </Superficie>
      ) : null}
      <ConfirmDialog aberto={confirmar} titulo="Gravar só as linhas corretas?" variante="primario" rotuloConfirmar="Gravar linhas corretas"
        mensagem={`${r?.erros?.length ?? 0} linhas com erro ficarão de fora. Depois você pode corrigi-las no arquivo e importar de novo só elas.`} onConfirmar={() => void enviar(false)} onCancelar={() => setConfirmar(false)} />
    </Tela>
  );
}
