import { View } from "react-native";
import qrcode from "qrcode-generator";
import { QR } from "@/theme/tokens";

/** QR em Views (sem SVG nem imagem remota: o segredo nunca sai do aparelho).  */
export function QrCode({ valor, tamanho = 200 }: { valor: string; tamanho?: number }) {
  const qr = qrcode(0, "M");
  qr.addData(valor); qr.make();
  const n = qr.getModuleCount();
  const m = Math.floor(tamanho / (n + 2));
  const linhas = Array.from({ length: n }, (_, r) => {
    const runs: { ini: number; len: number }[] = [];
    for (let c = 0; c < n; c++) if (qr.isDark(r, c)) { const u = runs[runs.length - 1]; if (u && u.ini + u.len === c) u.len++; else runs.push({ ini: c, len: 1 }); }
    return runs;
  });
  return (
    <View accessibilityLabel="QR code para o aplicativo autenticador" accessible style={{ backgroundColor: QR.fundo, padding: m, alignSelf: "flex-start" }}>
      {linhas.map((runs, r) => (
        <View key={r} style={{ height: m, width: n * m }}>
          {runs.map((u) => <View key={u.ini} style={{ position: "absolute", left: u.ini * m, width: u.len * m, height: m, backgroundColor: QR.tinta }} />)}
        </View>
      ))}
    </View>
  );
}
