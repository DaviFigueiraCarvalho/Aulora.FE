import { useRouter, type Href } from "expo-router";
import { View } from "react-native";
import { caminho } from "@/shell/navegacao";
import { espaco } from "@/theme/tokens";
import { Botao, Tela, Texto } from "@/ui";

/** Início da coordenação: o servidor não libera o painel para este perfil (GAPS.md), então só os atalhos do trabalho dela. */
export default function Painel() {
  const r = useRouter();
  return (
    <Tela>
      <Texto variante="titulo">Painel</Texto>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: espaco.md }}>
        <Botao rotulo="Turmas" icone="groups" onPress={() => r.push(caminho("coordenacao", "turmas") as Href)} />
        <Botao rotulo="Lançamento de notas" icone="grid-on" variante="secundario" onPress={() => r.push(caminho("coordenacao", "mapao") as Href)} />
      </View>
    </Tela>
  );
}
