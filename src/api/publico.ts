import type { components } from "./schema";
import { requisitar } from "./client";

export type TemaPublico = components["schemas"]["TemaPublicoResponse"];
export type Features = components["schemas"]["FeaturesResponse"];

// `escola` só no app/dev; no web o servidor deduz a escola do subdomínio (Origin).
export const temaPublico = (escola: string | null, sinal?: AbortSignal) =>
  requisitar<TemaPublico>("GET", "/api/v1/public/tema", { consulta: { escola }, auth: false, sinal });
export const features = (escola: string | null, sinal?: AbortSignal) =>
  requisitar<Features>("GET", "/api/v1/features", { consulta: { escola }, auth: false, sinal });
