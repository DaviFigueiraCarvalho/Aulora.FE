/** Web: baixa o arquivo pelo navegador. */
export async function entregarArquivo(nome: string, bytes: ArrayBuffer, mime: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const a = document.createElement("a");
  a.href = url; a.download = nome; a.click();
  URL.revokeObjectURL(url);
}
