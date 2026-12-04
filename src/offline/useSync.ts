import { useSyncExternalStore } from "react";
import { assinar, lerEstado, type Estado } from "./motor";
import { resumir, type Resumo } from "./regras";

export const useSync = (): Estado & { resumo: Resumo } => {
  const e = useSyncExternalStore(assinar, lerEstado, lerEstado);
  return { ...e, resumo: resumir(e.itens) };
};
