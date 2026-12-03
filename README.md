# Aulora.App

Frontend do Aulora (web, iOS, Android) em Expo + React Native + react-native-web, uma base de código.

## Instalação
```bash
npm install          # .npmrc já define legacy-peer-deps
cp .env.example .env # ajuste os valores
```

## Execução
| Script | O que faz |
|---|---|
| `npm run dev` | servidor Expo (QR para celular, `w` para web) |
| `npm run web` | só web |
| `npm run typecheck` / `lint` / `test` | TypeScript estrito, ESLint, Vitest |
| `npm run build:web` | exporta o web para `dist/` |
| `npm run gen:api` | gera `src/api/schema.d.ts` a partir de `api.json` |

## Variáveis (`.env`)
| Variável | Uso |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL base da API |
| `EXPO_PUBLIC_COLOR_MAIN` | cor PRINCIPAL da marca (`#RRGGBB`) |
| `EXPO_PUBLIC_COLOR_ACCENT` | cor de DESTAQUE da marca (`#RRGGBB`) |

A interface é bicolor: tudo mais (neutros, estados, modo escuro, texto sobre cor) é derivado das duas em `src/theme/tokens.ts`, com contraste WCAG AA validado em `src/theme/contraste.ts`. Valor inválido: erro explícito em desenvolvimento; em produção cai no par padrão. No plano Personalizado o par vem da API e substitui este.
**`EXPO_PUBLIC_*` é embutido no build: trocar a cor exige reiniciar o servidor (`npx expo start -c`) ou refazer o build.**
Nenhum hex fora de `src/theme/tokens.ts`.

## Gerar os tipos do OpenAPI
1. Suba a API e salve o Swagger v1: `curl http://localhost:5000/swagger/v1/swagger.json -o api.json` (ajuste a porta).
2. `npm run gen:api`. Não edite `src/api/schema.d.ts`.

## Estado
Fase 1: só o protótipo descartável do mapão (`src/prototype/`, rota `/prototipo`) e o teste de banco local (`/prototipo-sqlite`). Ver `docs/decisoes.md`, `FRONTEND_STATUS.md`, `GAPS.md`.

## Design system (Fase 2)
- Componentes em `src/ui` (importe de `@/ui`); tokens e tema em `src/theme`. Contexto de produto e de design: `PRODUCT.md` e `DESIGN.md`.
- Galeria de componentes (só em desenvolvimento): `/galeria`, em claro/escuro e com dois pares de marca.
- Componente novo com cor nova: acrescente o par em `src/ui/paresDeCor.ts`; `npm test` valida o contraste AA em 4 pares de marca × claro/escuro.
