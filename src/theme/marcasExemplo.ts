// Pares de marca para galeria e testes (prova de que o bicolor é configurável). Hex fica no tema, nunca nas telas.
import type { Marca } from "./tokens";

export const MARCAS_EXEMPLO: Record<string, Marca> = {
  "verde-azulado/branco (padrão)": { principal: "#087F83", destaque: "#FFFFFF" },
  "vinho/âmbar": { principal: "#7A1F3D", destaque: "#E9A23B" },
  "azul-marinho/limão": { principal: "#13294B", destaque: "#C6E64A" },
  "amarelo-claro/preto (extremo)": { principal: "#FFE34D", destaque: "#111111" },
};
