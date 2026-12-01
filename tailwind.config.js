/** NativeWind só para layout utilitário; cores vêm de src/theme/tokens (nenhum hex aqui). */
module.exports = {
  content: ["./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: { extend: {} },
};
