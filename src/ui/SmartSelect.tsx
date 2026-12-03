// Combobox pesquisável. Porte para React Native do SmartSelect do ICR (mesma API e mesmo comportamento):
// busca com debounce de 300 ms, paginação infinita e estados de carregando / vazio / erro.
// A lista abre logo abaixo do campo (ou acima, se faltar espaço), com a busca no topo.
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View, useWindowDimensions,
} from "react-native";
import { ALVO_MIN, espaco, fonte, raio, type Tokens } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { fetchDeLista, type SmartSelectOption } from "./fetchDeLista";

export { fetchDeLista, type SmartSelectOption };

export interface SmartSelectProps {
  label: string;
  selectedId: number | string | "";
  selectedItem: SmartSelectOption | null;
  onSelect: (id: number | string, item: SmartSelectOption) => void;
  /** Devolve a página `page` (começa em 1) filtrada por `query`. Menos de `pageSize` itens = última página. */
  fetchItems: (page: number, query: string) => Promise<SmartSelectOption[]>;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  searchable?: boolean;
  pageSize?: number;
  /** Cor do rótulo quando o campo fica sobre um fundo colorido (ex.: faixa principal). */
  corRotulo?: string;
}

const PAGE_SIZE = 10;
const DEBOUNCE_MS = 300;
const ALTURA_LISTA = 340;

export function SmartSelect({
  label, selectedId, selectedItem, onSelect, fetchItems, placeholder = "Selecione...", required = false,
  disabled = false, searchable = true, pageSize = PAGE_SIZE, corRotulo,
}: SmartSelectProps) {
  const t = useTema();
  const e = criarEstilos(t);
  const { height: alturaTela } = useWindowDimensions();
  const gatilhoRef = useRef<ComponentRef<typeof Pressable>>(null);
  const [pos, setPos] = useState({ x: 0, y: 0, w: 0, h: 0 });

  const [aberto, setAberto] = useState(false);
  const [query, setQuery] = useState("");
  const [itens, setItens] = useState<SmartSelectOption[]>([]);
  const [carregando, setCarregando] = useState(false);
  const [temMais, setTemMais] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const pagina = useRef(1);
  const geracao = useRef(0); // descarta respostas de buscas antigas
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const carregar = useCallback(
    async (n: number, q: string, anexar: boolean) => {
      const minha = ++geracao.current;
      setCarregando(true);
      setErro(null);
      try {
        const novos = await fetchItems(n, q);
        if (minha !== geracao.current) return;
        pagina.current = n;
        setTemMais(novos.length >= pageSize);
        setItens((prev) => (anexar ? [...prev, ...novos] : novos));
      } catch (err) {
        if (minha !== geracao.current) return;
        setErro(err instanceof Error ? err.message : "Erro ao carregar itens");
      } finally {
        if (minha === geracao.current) setCarregando(false);
      }
    },
    [fetchItems, pageSize],
  );

  const abrir = () => {
    if (disabled) return;
    gatilhoRef.current?.measureInWindow((x, y, w, h) => {
      setPos({ x, y, w, h });
      setQuery("");
      setItens([]);
      setTemMais(true);
      setAberto(true);
      void carregar(1, "", false);
    });
  };

  const fechar = () => {
    if (timer.current) clearTimeout(timer.current);
    geracao.current++;
    setAberto(false);
  };

  const buscar = (q: string) => {
    setQuery(q);
    setTemMais(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void carregar(1, q, false), DEBOUNCE_MS);
  };

  const maisUma = () => {
    if (temMais && !carregando && !erro) void carregar(pagina.current + 1, query, true);
  };

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const escolher = (o: SmartSelectOption) => {
    onSelect(o.id, o);
    fechar();
  };

  const abaixo = alturaTela - (pos.y + pos.h) >= ALTURA_LISTA + 24 || pos.y < ALTURA_LISTA;
  const painelPos = { left: pos.x, width: pos.w, ...(abaixo ? { top: pos.y + pos.h + 4 } : { bottom: alturaTela - pos.y + 4 }) };

  return (
    <View style={e.campo}>
      <Text style={[e.rotulo, corRotulo ? { color: corRotulo } : null]}>
        {label}{required ? " *" : ""}
      </Text>
      <Pressable
        ref={gatilhoRef}
        onPress={abrir}
        disabled={disabled}
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityState={{ expanded: aberto, disabled }}
        style={({ pressed }) => [e.gatilho, disabled && e.desligado, pressed && e.gatilhoPressed]}
      >
        <Text style={[e.gatilhoTxt, !selectedItem && e.placeholder]} numberOfLines={1}>
          {selectedItem ? selectedItem.name : placeholder}
        </Text>
        <Text style={e.seta} accessibilityElementsHidden importantForAccessibility="no">▾</Text>
      </Pressable>

      <Modal visible={aberto} transparent animationType="fade" onRequestClose={fechar} statusBarTranslucent>
        <Pressable style={e.fundoModal} onPress={fechar} accessibilityLabel="Fechar">
          {/* O painel captura o toque para não fechar ao tocar dentro dele. */}
          <Pressable style={[e.painel, painelPos]} onPress={() => {}} accessible={false}>
            {searchable ? (
              <TextInput
                autoFocus
                value={query}
                onChangeText={buscar}
                placeholder={`Buscar ${label.toLowerCase()}`}
                placeholderTextColor={t.textoSuave}
                accessibilityLabel={`Buscar ${label.toLowerCase()}`}
                style={e.busca}
              />
            ) : null}
            <FlatList
              data={itens}
              keyExtractor={(o) => String(o.id)}
              keyboardShouldPersistTaps="handled"
              onEndReached={maisUma}
              onEndReachedThreshold={0.4}
              style={e.lista}
              renderItem={({ item }) => {
                const ativo = String(item.id) === String(selectedId);
                return (
                  <Pressable
                    onPress={() => escolher(item)}
                    accessibilityRole="menuitem"
                    accessibilityState={{ selected: ativo }}
                    style={({ pressed }) => [e.item, ativo && e.itemAtivo, pressed && e.itemPressed]}
                  >
                    <Text style={[e.itemTxt, ativo && e.itemTxtAtivo]} numberOfLines={1}>{item.name}</Text>
                    {ativo ? <Text style={e.check}>✓</Text> : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                erro ? (
                  <Text style={e.erro} accessibilityRole="alert">{erro}</Text>
                ) : carregando ? undefined : (
                  <Text style={e.vazio}>{query.trim() ? "Nenhum resultado encontrado." : "Nenhum item disponível."}</Text>
                )
              }
              ListFooterComponent={
                carregando ? (
                  <View style={e.carregando}>
                    <ActivityIndicator color={t.principal} />
                    <Text style={e.vazio}>{itens.length ? "Carregando mais..." : "Carregando..."}</Text>
                  </View>
                ) : undefined
              }
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function criarEstilos(t: Tokens) {
  return StyleSheet.create({
    campo: { gap: espaco.xs, flexGrow: 1, flexBasis: 160, minWidth: 140 },
    rotulo: { color: t.texto, fontSize: fonte.pequena + 1, fontWeight: "600" },
    gatilho: {
      minHeight: ALVO_MIN, flexDirection: "row", alignItems: "center", gap: espaco.sm, paddingHorizontal: espaco.md,
      borderRadius: raio.md, borderWidth: 1, borderColor: t.borda, backgroundColor: t.superficie,
    },
    gatilhoPressed: { borderColor: t.foco },
    desligado: { opacity: 0.5 },
    gatilhoTxt: { flex: 1, color: t.texto, fontSize: fonte.corpo },
    placeholder: { color: t.textoSuave },
    seta: { color: t.textoSuave, fontSize: fonte.corpo },
    fundoModal: { flex: 1 },
    painel: {
      position: "absolute", maxHeight: ALTURA_LISTA, backgroundColor: t.superficie, borderRadius: raio.md,
      borderWidth: 1, borderColor: t.borda, padding: espaco.sm, gap: espaco.sm,
      boxShadow: t.elevacao.flutuante, elevation: 8,
    },
    busca: {
      minHeight: ALVO_MIN, paddingHorizontal: espaco.md, borderRadius: raio.md, borderWidth: 1, borderColor: t.borda,
      color: t.texto, fontSize: fonte.corpo, backgroundColor: t.fundo,
    },
    lista: { flexGrow: 0 },
    item: {
      minHeight: ALVO_MIN, flexDirection: "row", alignItems: "center", justifyContent: "space-between",
      paddingHorizontal: espaco.md, borderRadius: raio.sm,
    },
    itemAtivo: { backgroundColor: t.principalSuave },
    itemPressed: { backgroundColor: t.superficieAlt },
    itemTxt: { flex: 1, color: t.texto, fontSize: fonte.corpo },
    itemTxtAtivo: { fontWeight: "700" },
    check: { color: t.principal, fontSize: fonte.corpo, fontWeight: "700", paddingLeft: espaco.sm },
    vazio: { color: t.textoSuave, fontSize: fonte.pequena + 1, textAlign: "center", paddingVertical: espaco.md },
    erro: { color: t.erro, fontSize: fonte.pequena + 1, paddingVertical: espaco.md },
    carregando: { alignItems: "center", paddingVertical: espaco.md, gap: espaco.xs },
  });
}
