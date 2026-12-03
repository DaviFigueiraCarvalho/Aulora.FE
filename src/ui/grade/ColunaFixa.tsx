import { memo } from "react";
import { View } from "react-native";
import { espaco } from "@/theme/tokens";
import { useTema } from "@/theme/ThemeProvider";
import { Texto } from "../Texto";

export interface RotuloLinha { id: string; rotulo: string; /** Motivo do destaque, em texto (não só cor). */ motivo?: string; alerta?: boolean }

/** Coluna dos nomes: fica parada enquanto o resto rola na horizontal. */
export function ColunaFixa({ linhas, largura, altura }: { linhas: readonly RotuloLinha[]; largura: number; altura: number }) {
  return (
    <View style={{ width: largura }}>
      {linhas.map((l) => <Nome key={l.id} l={l} altura={altura} />)}
    </View>
  );
}

const Nome = memo(function Nome({ l, altura }: { l: RotuloLinha; altura: number }) {
  const t = useTema();
  return (
    <View
      accessible
      accessibilityLabel={l.motivo ? `${l.rotulo}, ${l.motivo}` : l.rotulo}
      style={{ height: altura, justifyContent: "center", paddingHorizontal: espaco.md, borderRightWidth: 1, borderBottomWidth: 1, borderColor: t.borda, backgroundColor: l.alerta ? t.superficieAlt : t.superficie }}
    >
      <Texto numberOfLines={1}>{l.rotulo}</Texto>
      {l.motivo ? <Texto variante="legenda" cor="erro" numberOfLines={1}>{l.motivo}</Texto> : null}
    </View>
  );
});
