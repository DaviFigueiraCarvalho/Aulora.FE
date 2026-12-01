# Status do frontend

| Feature (Mapa) | Estado | Verificado |
|---|---|---|
| 1. Setup (Expo, Router, NativeWind, lint, Vitest, scripts) | Feito | typecheck, lint, 13 testes e `build:web` verdes; bundle Android compila |
| 1. Cliente da API gerado (`gen:api`) | Script pronto; `api.json`/`schema.d.ts` pendentes | Não (backend fora do ar) |
| Tokens bicolor + contraste AA + escuro (`src/theme`) | Mínimo feito (Fase 2 refina) | Testes de contraste (claro/escuro) |
| 2. Protótipo do mapão (`src/prototype`, descartável) | Feito | Web em Chrome (390/1024/1600 px); nativo NÃO verificado |
| Teste de banco local (expo-sqlite) | Feito (descartável) | Web/wasm OK; nativo NÃO verificado |

Rotas: `/` → `/prototipo`, `/prototipo-sqlite`. Sem login nem API (fases 3+).
Decisão de stack: **recomendada, não final** — ver `docs/decisoes.md`.
