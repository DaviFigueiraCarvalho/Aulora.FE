import { Share } from "react-native";

/** Nativo: abre a folha de compartilhar com o CSV como texto (sem dependência de arquivos). */
export async function salvarArquivo(nome: string, conteudo: string): Promise<void> {
  await Share.share({ title: nome, message: conteudo });
}
