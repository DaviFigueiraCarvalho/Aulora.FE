// Só em desenvolvimento: todos os componentes em claro/escuro e com dois pares de marca (prova do bicolor configurável).
import { useState, type ReactNode } from "react";
import { ScrollView, Text, View, useWindowDimensions } from "react-native";
import { ThemeProvider, useTema } from "@/theme/ThemeProvider";
import { MARCAS_EXEMPLO } from "@/theme/marcasExemplo";
import { espaco, raio, tipografia } from "@/theme/tokens";
import type { Preferencia } from "@/theme/escola";
import {
  BannerOffline, Botao, Caixa, Campo, Carregando, Chave, ConfirmDialog, EstadoErro, EstadoVazio, Grade, Select, Superficie,
  Texto, ToastProvider, fetchDeLista, useToast, type LinhaGrade, type SmartSelectOption, type VarianteBotao,
} from "@/ui";

const MARCAS = [
  { nome: "Padrão do ambiente", marca: MARCAS_EXEMPLO["verde-azulado/branco (padrão)"]! },
  { nome: "Escola Personalizada (exemplo)", marca: MARCAS_EXEMPLO["vinho/âmbar"]! },
];
const ESQUEMAS: { nome: string; pref: Preferencia }[] = [{ nome: "claro", pref: "claro" }, { nome: "escuro", pref: "escuro" }];

export function Galeria() {
  const { width } = useWindowDimensions();
  const colunas = width >= 1100 ? 2 : 1;
  return (
    <ScrollView contentContainerStyle={{ padding: espaco.lg, gap: espaco.lg, flexDirection: "row", flexWrap: "wrap" }}>
      {MARCAS.flatMap((m) => ESQUEMAS.map((e) => (
        <View key={m.nome + e.nome} style={{ width: colunas === 2 ? "49%" : "100%", minWidth: 300 }}>
          <ThemeProvider marcaInicial={m.marca} preferenciaInicial={e.pref}>
            <ToastProvider>
              <Painel titulo={`${m.nome} · ${e.nome}`} />
            </ToastProvider>
          </ThemeProvider>
        </View>
      )))}
    </ScrollView>
  );
}

const OPCOES = ["Opção A", "Opção B", "Opção C"];
const GRADE_LINHAS: LinhaGrade[] = [
  { id: "1", rotulo: "Linha 1", celulas: ["7,2", "8,5", "7,9"], alertas: [false, false, false] },
  { id: "2", rotulo: "Linha 2", motivo: "abaixo do mínimo", alerta: true, celulas: ["4,0", "3,5", "3,8"], alertas: [false, false, true] },
  { id: "3", rotulo: "Linha 3", celulas: ["9,0", "", "9,0"] },
];

function Painel({ titulo }: { titulo: string }) {
  const t = useTema();
  const toast = useToast();
  const [texto, setTexto] = useState("");
  const [caixa, setCaixa] = useState(true);
  const [chave, setChave] = useState(false);
  const [dialogo, setDialogo] = useState(false);
  const [sel, setSel] = useState<SmartSelectOption>({ id: 0, name: OPCOES[0]! });
  const [valores, setValores] = useState(GRADE_LINHAS);
  const editar = (l: number, c: number, txt: string) => {
    const n = Number(txt.replace(",", "."));
    if (txt.trim() === "" ) { setValores((v) => v.map((x, i) => (i === l ? { ...x, celulas: x.celulas.map((y, j) => (j === c ? "" : y)) } : x))); return null; }
    if (!Number.isFinite(n) || n < 0 || n > 10) return "Use um valor de 0 a 10, como 7,5.";
    setValores((v) => v.map((x, i) => (i === l ? { ...x, celulas: x.celulas.map((y, j) => (j === c ? n.toFixed(1).replace(".", ",") : y)) } : x)));
    return null;
  };
  return (
    <View style={{ backgroundColor: t.fundo, borderRadius: raio.md, borderWidth: 1, borderColor: t.borda, padding: espaco.lg, gap: espaco.xl }}>
      <Texto variante="subtitulo">{titulo}</Texto>

      <Bloco nome="Marca derivada">
        <View style={{ flexDirection: "row", height: 28, borderRadius: raio.sm, overflow: "hidden" }}>
          {t.escala.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}
        </View>
        <View style={{ flexDirection: "row", gap: espaco.sm }}>
          <Amostra cor={t.principal} texto={t.sobrePrincipal} rotulo="principal" />
          <Amostra cor={t.destaque} texto={t.sobreDestaque} rotulo="destaque" borda={t.borda} />
          <Amostra cor={t.superficieAlt} texto={t.texto} rotulo="neutro" borda={t.borda} />
        </View>
      </Bloco>

      <Bloco nome="Tipografia">
        {(Object.keys(tipografia) as (keyof typeof tipografia)[]).map((k) => <Texto key={k} variante={k}>{k} · Chamada da 7ª A</Texto>)}
      </Bloco>

      <Bloco nome="Botões">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
          {(["primario", "secundario", "destrutivo", "fantasma"] as VarianteBotao[]).map((v) => <Botao key={v} rotulo={v} variante={v} onPress={() => toast(`Botão ${v}`)} />)}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
          <Botao rotulo="Desabilitado" desabilitado />
          <Botao rotulo="Salvando" carregando />
        </View>
      </Bloco>

      <Bloco nome="Campos">
        <Campo rotulo="Nome" value={texto} onChangeText={setTexto} ajuda="Como aparece no boletim." />
        <Campo rotulo="Nota" defaultValue="11" erro="Use um valor de 0 a 10, como 7,5." keyboardType="decimal-pad" />
        <Campo rotulo="Bloqueado" editable={false} defaultValue="Somente leitura" />
        {/* O Select (SmartSelect) dimensiona por flex-basis: em coluna precisa de um contêiner em linha. */}
        <View style={{ flexDirection: "row" }}>
          <Select label="Turma" selectedId={sel.id} selectedItem={sel} searchable={false} fetchItems={fetchDeLista(OPCOES)} onSelect={(_, o) => setSel(o)} />
        </View>
        <Caixa rotulo="Lembrar deste aparelho" valor={caixa} onChange={setCaixa} />
        <Chave rotulo="Receber avisos" ajuda="Só do que for da sua turma." valor={chave} onChange={setChave} />
      </Bloco>

      <Bloco nome="Estados">
        <BannerOffline offline pendentes={3} />
        <Superficie><EstadoVazio titulo="Nenhum aluno na turma" descricao="Matricule alunos para começar a chamada." acao={{ rotulo: "Matricular aluno", onPress: () => toast("Ação do vazio", "info") }} /></Superficie>
        <EstadoErro mensagem="Não foi possível carregar a turma. Verifique a conexão." onTentar={() => toast("Tentando de novo", "sucesso")} />
        <Superficie><Carregando /></Superficie>
      </Bloco>

      <Bloco nome="Sobreposições">
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.sm }}>
          <Botao rotulo="Toast de sucesso" variante="secundario" onPress={() => toast("Presença salva.", "sucesso")} />
          <Botao rotulo="Toast de erro" variante="secundario" onPress={() => toast("Não foi possível salvar. Tente de novo.", "erro")} />
          <Botao rotulo="Confirmar ação" variante="secundario" onPress={() => setDialogo(true)} />
        </View>
        <ConfirmDialog
          aberto={dialogo} titulo="Fechar o 1º bimestre?" mensagem="Depois de fechado, só a coordenação corrige notas, com motivo registrado."
          rotuloConfirmar="Fechar bimestre" onCancelar={() => setDialogo(false)} onConfirmar={() => { setDialogo(false); toast("Bimestre fechado.", "sucesso"); }}
        />
      </Bloco>

      <Bloco nome="Grade editável (base do mapão)">
        <View style={{ height: 230, borderWidth: 1, borderColor: t.borda }}>
          <Grade
            tituloLinhas="Aluno"
            colunas={[{ id: "a", titulo: "Av1", editavel: true }, { id: "b", titulo: "Trabalho", editavel: true }, { id: "m", titulo: "Média" }]}
            linhas={valores}
            onEditar={editar}
          />
        </View>
      </Bloco>
    </View>
  );
}

function Bloco({ nome, children }: { nome: string; children: ReactNode }) {
  return (
    <View style={{ gap: espaco.md }}>
      <Texto variante="rotulo" cor="textoSuave">{nome}</Texto>
      {children}
    </View>
  );
}

function Amostra({ cor, texto, rotulo, borda }: { cor: string; texto: string; rotulo: string; borda?: string }) {
  return (
    <View style={{ flex: 1, minHeight: 44, borderRadius: raio.sm, backgroundColor: cor, borderWidth: borda ? 1 : 0, borderColor: borda, justifyContent: "center", paddingHorizontal: espaco.md }}>
      <Text style={[tipografia.rotulo, { color: texto }]}>{rotulo}</Text>
    </View>
  );
}
