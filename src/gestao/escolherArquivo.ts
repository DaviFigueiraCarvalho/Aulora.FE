import { getDocumentAsync } from "expo-document-picker";

export interface ArquivoEscolhido { blob: Blob; nome: string }
/** Nativo: seletor de arquivos do sistema (CSV). `null` = a pessoa cancelou. */
export async function escolherCsv(): Promise<ArquivoEscolhido | null> {
  const r = await getDocumentAsync({ type: ["text/csv", "text/comma-separated-values", "text/plain", "application/vnd.ms-excel"], copyToCacheDirectory: true, multiple: false });
  const a = r.canceled ? null : r.assets[0];
  if (!a) return null;
  return { blob: await (await fetch(a.uri)).blob(), nome: a.name };
}
