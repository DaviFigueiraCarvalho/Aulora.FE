# Status do frontend

| Feature (Mapa) | Estado | Verificado |
|---|---|---|
| 1. Setup (Expo, Router, NativeWind, lint, Vitest, scripts) | Feito | typecheck, lint, testes e `build:web` verdes; bundle Android compila |
| 1. Cliente da API gerado (`gen:api`) | `api.json` e `schema.d.ts` gerados em 2026-12-03 | `typecheck` |
| 2. Protótipo do mapão e do diário (`src/prototype`, descartável) | Feito (mapão com colunas definidas pela escola e média direta; diário com edição de falta/conteúdo e "nova aula" com todos presentes) | Web em Chrome; nativo NÃO verificado |
| 3. Tokens bicolor (escala, estados, texto sobre cor, escuro, tipografia, elevação, movimento, breakpoints) | Feito | Testes de contraste AA em 4 pares de marca × claro/escuro |
| 3. `ThemeProvider` (par do ambiente; tema da escola via `definirEscola`; claro/escuro/sistema) | Feito | Testes de `resolverMarca`/`resolverEsquema`; a galeria usa dois pares via props; `definirEscola` em tempo de execução NÃO foi exercitado em tela; **nenhum endpoint consome o tema ainda (fase 3)** |
| 3. Biblioteca `src/ui` (Tela, Superficie, Texto, Botao, Campo, Select=SmartSelect, Caixa, Chave, Toast, Dialogo, ConfirmDialog, EstadoVazio, EstadoErro, Carregando, BannerOffline) | Feito | Galeria `/galeria` (dev) em 390 px e 1500 px, sem erro de console e sem rolagem horizontal; contraste testado |
| 3. Base da grade (`ui/grade`: Grade, CelulaEditavel, ColunaFixa) | Feito, sem dados reais | Galeria; o mapão real (fase 6) a usa |
| `PRODUCT.md` e `DESIGN.md` | Criados (PRODUCT.md **inferido**, a confirmar pelo dono) | — |

**Pré-condição da Fase 2 (stack confirmada):** NÃO estava confirmada (ver `docs/decisoes.md`: falta teste em Android/iOS reais e com professor). A fila foi liberada pelo dono mesmo assim; a Fase 2 seguiu, e a confirmação continua pendente.

**Verificação:** `typecheck`, `lint`, 38 testes, `expo export --platform web` e `expo export --platform android` (apenas bundle). Nativo (iOS/Android) **NÃO verificado**: sem aparelho/emulador. Leitor de tela, teclado nativo e fonte ajustável do sistema NÃO testados; só rótulos, papéis e estados de acessibilidade foram definidos em código.

Rotas: `/` → `/prototipo`, `/prototipo-sqlite`, `/diario`, `/galeria` (só em desenvolvimento). Sem login nem API (fases 3+).

## Fase 3 — API, autenticação, shell e rotas
| Item | Estado | Verificado |
|---|---|---|
| Cliente HTTP (`src/api/client.ts`), recursos `auth`, `publico`, `configuracoes` | Feito | Testes: 401 → refresh único → repete; 401 após refresh falho; 429 com espera |
| Identificação da escola + tema público antes do login | Feito (web: subdomínio; app: código lembrado) | Testes do tema; moldura vista no navegador; com escola real NÃO verificado |
| Sessão longa (restauração silenciosa, refresh único, cookie HttpOnly no web, SecureStore no app, logout, sair de todos) | Feito | 6 testes do gestor; contra o servidor real NÃO verificado |
| `podeFazer`, `RotaProtegida`, perfis | Feito | Testes de permissão |
| Shell: professor (abas), demais (lateral/compacto), cabeçalho, offline, conta | Feito | `build:web` e bundle Android; telas autenticadas NÃO vistas |
| `useCapacidade`/`useConfig` | Feito; configs só para Direção (contrato pendente) | — |
| Biometria opcional | Feito no código | Não (sem aparelho) |
| Protótipos só em dev | Feito | — |
Validações: `typecheck`, `lint`, 52 testes, `expo export` web e android (bundle). Nativo NÃO executado.
