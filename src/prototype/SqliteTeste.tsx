// PROTÓTIPO DESCARTÁVEL: teste rápido do expo-sqlite (sem sync). Mede abrir, gravar 480 células em lote,
// ler tudo e atualizar uma célula 100 vezes (uma por toque do professor).
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { openDatabaseAsync } from "expo-sqlite";
import { ALVO_MIN, espaco, fonte, raio } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";

const agora = () => globalThis.performance?.now() ?? Date.now();
const ms = (d: number) => `${Math.round(d)} ms`;

export function SqliteTeste() {
  const t = useTema();
  const [linhas, setLinhas] = useState<string[]>([]);
  const [rodando, setRodando] = useState(false);

  async function rodar() {
    setRodando(true);
    setLinhas([]);
    const log = (s: string) => setLinhas((p) => [...p, s]);
    try {
      let t0 = agora();
      const db = await openDatabaseAsync("aulora-prototipo.db");
      log(`abrir banco: ${ms(agora() - t0)}`);
      await db.execAsync(
        "DROP TABLE IF EXISTS celula; CREATE TABLE celula (aluno INTEGER, coluna INTEGER, valor REAL, PRIMARY KEY (aluno, coluna));",
      );
      t0 = agora();
      await db.withTransactionAsync(async () => {
        for (let a = 0; a < 40; a++)
          for (let c = 0; c < 12; c++)
            await db.runAsync("INSERT INTO celula (aluno, coluna, valor) VALUES (?, ?, ?)", a, c, (a + c) % 11);
      });
      log(`gravar 480 células em 1 transação: ${ms(agora() - t0)}`);
      t0 = agora();
      const todas = await db.getAllAsync("SELECT * FROM celula");
      log(`ler ${todas.length} células: ${ms(agora() - t0)}`);
      t0 = agora();
      for (let i = 0; i < 100; i++) await db.runAsync("UPDATE celula SET valor = ? WHERE aluno = ? AND coluna = ?", i % 11, i % 40, i % 12);
      log(`100 atualizações avulsas (1 por toque): ${ms(agora() - t0)} no total`);
      await db.closeAsync();
      log("resultado: OK");
    } catch (erro) {
      log(`FALHOU: ${erro instanceof Error ? erro.message : String(erro)}`);
    } finally {
      setRodando(false);
    }
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.fundo }} contentContainerStyle={{ padding: espaco.lg, gap: espaco.md }}>
      <Text style={{ color: t.texto, fontSize: fonte.titulo, fontWeight: "700" }} accessibilityRole="header">
        Teste do banco local (expo-sqlite)
      </Text>
      <Text style={{ color: t.textoSuave, fontSize: fonte.corpo }}>
        Protótipo descartável. Grava e lê dados de teste neste aparelho; não envia nada.
      </Text>
      <Pressable
        onPress={rodar}
        disabled={rodando}
        accessibilityRole="button"
        style={[
          { minHeight: ALVO_MIN, borderRadius: raio.md, alignItems: "center", justifyContent: "center", backgroundColor: t.principal },
          rodando && { backgroundColor: t.desabilitado },
        ]}
      >
        <Text style={{ color: rodando ? t.sobreDesabilitado : t.sobrePrincipal, fontSize: fonte.corpo, fontWeight: "700" }}>
          {rodando ? "Rodando…" : "Rodar teste"}
        </Text>
      </Pressable>
      <View accessibilityLiveRegion="polite" style={{ gap: espaco.xs }}>
        {linhas.map((l) => (
          <Text key={l} style={[s.linha, { color: l.startsWith("FALHOU") ? t.erro : t.texto }]} testID="sqlite-linha">
            {l}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({ linha: { fontSize: fonte.corpo, fontVariant: ["tabular-nums"] } });
