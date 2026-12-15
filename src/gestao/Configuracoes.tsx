import { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { ErroApi, mensagemDeErro } from "@/api/client";
import { configuracoesDaEscola, salvarConfiguracoes, type Configuracao } from "@/api/gestao";
import { Estado, Linha, useCarga } from "@/secretaria/comum";
import { useTelaSensivel } from "@/seguranca/tela";
import { criarTokens, espaco, raio, type Esquema } from "@/theme/tokens";
import { Botao, Campo, Chave, Superficie, Tela, Texto, useToast } from "@/ui";
import { ORIGEM, agruparConfig, avaliarPar, itensAlterados, paraTexto, tipoDoCampo, validarCampo } from "./regras";

/** Como o par de cores fica nos dois modos, com os mesmos tokens do app (nada pintado à mão). */
function PreviaTema({ principal, destaque }: { principal: string; destaque: string }) {
  const par = avaliarPar(principal, destaque);
  const marca = { principal: principal.trim(), destaque: destaque.trim() };
  const modos = useMemo(() => (par ? (["light", "dark"] as Esquema[]).map((e) => criarTokens(marca, e)) : []), [par, marca.principal, marca.destaque]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!par) return <Texto variante="legenda" cor="textoSuave">A prévia aparece quando as duas cores estiverem completas (#RRGGBB).</Texto>;
  return (
    <View style={{ gap: espaco.sm }} accessibilityLabel="Prévia do tema">
      <Texto variante="rotulo">Prévia</Texto>
      <Linha gap={espaco.md}>
        {modos.map((t) => (
          <View key={t.esquema} style={{ flexGrow: 1, flexBasis: 200, backgroundColor: t.fundo, borderRadius: raio.md, borderWidth: 1, borderColor: t.borda, padding: espaco.md, gap: espaco.sm }}>
            <View style={{ backgroundColor: t.principal, borderRadius: raio.sm, padding: espaco.sm }}><Text2 cor={t.sobrePrincipal}>Barra da escola</Text2></View>
            <Text2 cor={t.texto}>{t.esquema === "light" ? "Modo claro" : "Modo escuro"}</Text2>
            <View style={{ alignSelf: "flex-start", backgroundColor: t.destaque, borderRadius: raio.pilula, paddingHorizontal: espaco.md, paddingVertical: espaco.xs }}><Text2 cor={t.sobreDestaque}>Item ativo</Text2></View>
          </View>
        ))}
      </Linha>
      <Texto variante="legenda" cor={par.ok ? "sucesso" : "erro"}>Contraste entre as cores: {par.razao.toFixed(1).replace(".", ",")}:1 — {par.ok ? "atende ao mínimo de 4,5:1." : "abaixo do mínimo de 4,5:1; o servidor vai recusar."}</Texto>
    </View>
  );
}
const Text2 = ({ cor, children }: { cor: string; children: string }) => <Text style={{ color: cor, fontSize: 14, fontWeight: "600" }}>{children}</Text>;

function Item({ c, valor, erro, onChange }: { c: Configuracao; valor: string; erro?: string | null; onChange: (v: string) => void }) {
  const tipo = tipoDoCampo(c);
  const padrao = paraTexto(c.padrao);
  const ajuda = [c.ajuda, c.origem ? `Valor ${ORIGEM[c.origem] ?? c.origem}.` : null].filter(Boolean).join(" ");
  const restaurar = c.editavel && valor !== padrao ? <Botao rotulo="Restaurar o padrão" icone="undo" variante="fantasma" descricao={`Restaurar o padrão de ${c.rotulo}`} onPress={() => onChange(padrao)} /> : null;
  if (!c.editavel) return <View style={{ gap: 2 }}><Texto>{c.rotulo}: <Texto variante="corpoForte">{tipo === "sim_nao" ? (valor === "true" ? "Ligado" : "Desligado") : valor || "—"}</Texto></Texto><Texto variante="legenda" cor="textoSuave">Só a plataforma altera este valor.</Texto></View>;
  return (
    <View style={{ gap: espaco.xs }}>
      {tipo === "sim_nao" ? <Chave rotulo={c.rotulo ?? ""} ajuda={ajuda} valor={valor === "true"} onChange={(v) => onChange(String(v))} />
        : <Campo rotulo={c.rotulo ?? ""} ajuda={ajuda} value={valor} onChangeText={onChange} erro={erro} autoCapitalize="none" autoCorrect={false}
            keyboardType={tipo === "numero" ? "number-pad" : tipo === "url" ? "url" : "default"} maxLength={tipo === "cor" ? 7 : undefined} />}
      {tipo === "sim_nao" && erro ? <Texto cor="erro">{erro}</Texto> : null}
      {restaurar ? <Linha>{restaurar}</Linha> : null}
    </View>
  );
}

const rascunhoDe = (l: readonly Configuracao[]) => Object.fromEntries(l.filter((c) => c.chave).map((c) => [c.chave!, paraTexto(c.valor)]));

/** Direção: UMA tela, desenhada pelo registro que o servidor devolve. Configuração nova no backend aparece aqui sozinha. */
function Editor({ inicial }: { inicial: Configuracao[] }) {
  const toast = useToast();
  const [lista, setLista] = useState<Configuracao[]>(inicial);
  const [rasc, setRasc] = useState<Record<string, string>>(() => rascunhoDe(inicial));
  const [erros, setErros] = useState<Record<string, string>>({});
  const [geral, setGeral] = useState<string | null>(null);
  const [motivo, setMotivo] = useState("");
  const [enviando, setEnviando] = useState(false);

  const carregar = (l: Configuracao[]) => { setLista(l); setRasc(rascunhoDe(l)); setErros({}); setGeral(null); };

  const alterados = itensAlterados(lista, rasc);
  async function salvar() {
    if (enviando) return;
    const e: Record<string, string> = {};
    for (const it of alterados) { const c = lista.find((x) => x.chave === it.chave)!; const m = validarCampo(c, rasc[it.chave]!); if (m) e[it.chave] = m; }
    setErros(e); setGeral(null);
    if (Object.keys(e).length) return;
    setEnviando(true);
    try { carregar(await salvarConfiguracoes(alterados, motivo.trim())); setMotivo(""); toast("Configurações salvas. Cores e logo aparecem no próximo acesso.", "sucesso"); }
    catch (x) {
      const msg = mensagemDeErro(x);
      const chave = x instanceof ErroApi ? lista.find((c) => c.chave && msg.startsWith(`${c.chave}:`))?.chave : undefined;
      if (chave) setErros({ [chave]: msg.slice(chave.length + 1).trim() }); else setGeral(msg);
    } finally { setEnviando(false); }
  }

  return (
    <>
          {agruparConfig(lista).map((g) => (
            <Superficie key={g.chave}>
              <View style={{ gap: espaco.lg }}>
                <Texto variante="subtitulo">{g.titulo}</Texto>
                {g.itens.map((c) => <Item key={c.chave} c={c} valor={rasc[c.chave!] ?? ""} erro={erros[c.chave!]} onChange={(v) => setRasc((r) => ({ ...r, [c.chave!]: v }))} />)}
                {g.chave === "tema" ? <PreviaTema principal={rasc["tema.cor_principal"] ?? ""} destaque={rasc["tema.cor_destaque"] ?? ""} /> : null}
              </View>
            </Superficie>
          ))}
          <Superficie tom="alt">
            <View style={{ gap: espaco.md }}>
              {geral ? <Texto cor="erro" accessibilityLiveRegion="polite">{geral}</Texto> : null}
              <Campo rotulo="Motivo da alteração" ajuda="Opcional. Fica na auditoria." value={motivo} onChangeText={setMotivo} editable={!enviando} />
              <Linha>
                <Botao rotulo={alterados.length ? `Salvar ${alterados.length} ${alterados.length === 1 ? "alteração" : "alterações"}` : "Salvar"} carregando={enviando} desabilitado={alterados.length === 0} onPress={() => void salvar()} />
                <Botao rotulo="Descartar" icone="close" variante="fantasma" desabilitado={alterados.length === 0 || enviando} onPress={() => carregar(lista)} />
              </Linha>
            </View>
          </Superficie>
    </>
  );
}

export function Configuracoes() {
  useTelaSensivel();
  const { dados, erro, recarregar } = useCarga((s) => configuracoesDaEscola(s), []);
  return (
    <Tela>
      <Texto variante="titulo">Configurações da escola</Texto>
      <Estado erro={erro} carregando={dados === null && !erro} onTentar={recarregar} rotulo="Carregando configurações" />
      {dados ? <Editor inicial={dados} /> : null}
    </Tela>
  );
}
