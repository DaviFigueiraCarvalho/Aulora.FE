const expo = require("eslint-config-expo/flat");

module.exports = [
  ...expo,
  { ignores: ["dist/*", "src/api/schema.d.ts", ".expo/*"] },
  // O resolver do plugin import não carrega com TypeScript 6; o tsc já valida imports/alias.
  { rules: { "import/namespace": "off", "import/no-unresolved": "off", "import/named": "off", "import/export": "off", "import/no-duplicates": "off", "import/default": "off", "import/no-named-as-default": "off", "import/no-named-as-default-member": "off" } },
  // Segurança (ASVS V5/V14): sem HTML cru e sem console em código de produção (dado de aluno nunca em log).
  { files: ["src/**/*.{ts,tsx}", "app/**/*.{ts,tsx}"], ignores: ["**/*.test.ts", "src/dev/**", "src/prototype/**"],
    rules: {
      "no-console": "error",
      "no-restricted-syntax": ["error", { selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']", message: "HTML cru é proibido (XSS)." }],
    } },
];
