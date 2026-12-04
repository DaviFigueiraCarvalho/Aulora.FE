export interface ArquivoEscolhido { blob: Blob; nome: string }
/** Web: abre o seletor do navegador. `null` = cancelou (o evento `cancel` existe nos navegadores atuais). */
export function escolherCsv(): Promise<ArquivoEscolhido | null> {
  return new Promise((resolve) => {
    const i = document.createElement("input");
    i.type = "file"; i.accept = ".csv,text/csv,text/plain";
    i.onchange = () => { const f = i.files?.[0]; resolve(f ? { blob: f, nome: f.name } : null); };
    i.oncancel = () => resolve(null);
    i.click();
  });
}
