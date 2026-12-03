/** NativeWind só para layout utilitário; cores vêm de src/theme/tokens (nenhum hex aqui). */
module.exports = {
  darkMode: "class", // 'media' (padrão) faz o NativeWind lançar erro na web ao sincronizar o esquema; as cores vêm dos tokens, não de dark:
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: { extend: {} },
};
