import type { TemaEscola } from "./escola";

/** Web: título da aba e favicon da escola, sem recarregar. */
export function aplicarIdentidade(escola: TemaEscola | null): void {
  if (typeof document === "undefined") return;
  if (escola?.nome) document.title = escola.nome;
  if (escola?.faviconUrl) {
    let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = escola.faviconUrl;
  }
}
