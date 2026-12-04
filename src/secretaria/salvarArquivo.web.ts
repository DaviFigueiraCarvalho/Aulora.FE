/** Web: baixa o arquivo pelo navegador. */
export async function salvarArquivo(nome: string, conteudo: string): Promise<void> {
  const url = URL.createObjectURL(new Blob([conteudo], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${nome}.csv`; a.click();
  URL.revokeObjectURL(url);
}
