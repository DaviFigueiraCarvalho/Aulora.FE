# Aulora.FE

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
| `npm run test:e2e` | Playwright (web, 1280 px e 390 px) contra `dist/`; rode `npm run build:web` antes. API simulada, usa o Chrome instalado |
| `npm run gen:api` | gera `src/api/schema.d.ts` a partir de `api.json` |

## Variáveis (`.env`)
| Variável | Uso |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL base da API |
| `EXPO_PUBLIC_COLOR_MAIN` | cor PRINCIPAL da marca (`#RRGGBB`) |
| `EXPO_PUBLIC_COLOR_ACCENT` | cor de DESTAQUE da marca (`#RRGGBB`) |
| `EXPO_PUBLIC_BASE_DOMAIN` | web: domínio base das escolas (`https://{escola}.{dominio}`); o subdomínio identifica a escola. Vazio em desenvolvimento: usa o código digitado |

A interface é bicolor: tudo mais (neutros, estados, modo escuro, texto sobre cor) é derivado das duas em `src/theme/tokens.ts`, com contraste WCAG AA validado em `src/theme/contraste.ts`. Valor inválido: erro explícito em desenvolvimento; em produção cai no par padrão. No plano Personalizado o par vem da API e substitui este.
**`EXPO_PUBLIC_*` é embutido no build: trocar a cor exige reiniciar o servidor (`npx expo start -c`) ou refazer o build.**
Nenhum hex fora de `src/theme/tokens.ts`.

## Gerar os tipos do OpenAPI
1. Suba a API em Development e salve o Swagger v1: `curl http://localhost:5000/swagger/v1/swagger.json -o api.json` (ajuste a porta). Sem PostgreSQL basta `Database__ApplyMigrationsOnStartup=false`, uma `ConnectionStrings__DefaultConnection` qualquer e `Jwt__Key`: o Swagger sobe sem banco.
2. `npm run gen:api`. Não edite `src/api/schema.d.ts`.

## Login, sessão e rotas (Fase 3)
- Escola: web por subdomínio (o servidor deduz do `Origin`); app por código digitado no primeiro acesso e lembrado (SecureStore). Tema público (`/public/tema`) é aplicado antes do login.
- Sessão longa: ao abrir, restaura em silêncio. App: refresh token no SecureStore, enviado no corpo. Web: refresh SÓ em cookie HttpOnly (`credentials: include` + header `X-Aulora-Client: web`); access token só em memória. Um refresh por vez.
- Rotas por perfil são pastas reais (`app/professor`, `secretaria`, `coordenacao`, `direcao`): grupos `(x)` colidiriam em `/`. Login e escola ficam em `app/login.tsx` e `app/escola.tsx` (guardadas por `Stack.Protected`).
- Capacidades (`useCapacidade`) e configurações (`useConfig`) são carregadas no início da sessão; módulo desligado some do menu e a URL direta cai em "Área indisponível".
- Galeria de componentes (`/galeria`) só em desenvolvimento.
- Bloqueio biométrico opcional (conta → "Bloquear com biometria"); só nativo.

## Estado
Mapão real (Fase 6) em `src/mapao`: professor em Turmas → Mapão; coordenação, secretaria e direção no menu. O protótipo da Fase 1 foi removido. Ver `FRONTEND_STATUS.md`, `GAPS.md`.

## Design system (Fase 2)
- Componentes em `src/ui` (importe de `@/ui`); tokens e tema em `src/theme`. Contexto de produto e de design: `PRODUCT.md` e `DESIGN.md`.
- Galeria de componentes (só em desenvolvimento): `/galeria`, em claro/escuro e com dois pares de marca.
- Componente novo com cor nova: acrescente o par em `src/ui/paresDeCor.ts`; `npm test` valida o contraste AA em 4 pares de marca × claro/escuro.

## Segurança (Fase 10)
- `EXPO_PUBLIC_CACHE_OFFLINE_DIAS` (padrão 14): dias sem sincronizar até apagar o cache do aparelho. Embutida no build.
- Web: cabeçalhos/CSP em `public/_headers` e `hospedagem/nginx.conf.exemplo`; ver `docs/seguranca-web.md`.
- `app.json` usa `useSQLCipher` no `expo-sqlite`: precisa de build nativo (não roda no Expo Go).
- `npm run audit` falha em severidade alta (roda no CI). Matriz completa: `FRONTEND_SECURITY_CHECKLIST.md`.
