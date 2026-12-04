import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";

/** Nativo: grava o arquivo gerado pelo servidor no cache do aparelho e abre a folha de compartilhar. */
export async function entregarArquivo(nome: string, bytes: ArrayBuffer, mime: string): Promise<void> {
  const f = new File(Paths.cache, nome);
  f.create({ overwrite: true });
  f.write(new Uint8Array(bytes));
  await shareAsync(f.uri, { mimeType: mime, dialogTitle: nome });
}

/** Rótulo do botão que entrega um arquivo: no celular abre a folha de compartilhar. */
export const ROTULO_ENTREGA = "Compartilhar PDF";
