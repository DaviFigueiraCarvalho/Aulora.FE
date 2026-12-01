const expo = require("eslint-config-expo/flat");

module.exports = [
  ...expo,
  { ignores: ["dist/*", "src/api/schema.d.ts", ".expo/*"] },
  // O resolver do plugin import não carrega com TypeScript 6; o tsc já valida imports/alias.
  { rules: { "import/namespace": "off", "import/no-unresolved": "off", "import/named": "off", "import/export": "off", "import/no-duplicates": "off", "import/default": "off", "import/no-named-as-default": "off", "import/no-named-as-default-member": "off" } },
];
