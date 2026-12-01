# Decisões técnicas — Fase 1 (setup e protótipo do mapão)

Medições de 2026-12-01. **Esta é uma recomendação técnica, não a decisão final: a stack só é confirmada depois que um professor usar o protótipo em aparelho real.**

## Stack montada
Expo SDK 58 (React Native 0.88, React 19.3) + Expo Router + react-native-web + NativeWind 4 (Tailwind 3) + TypeScript 6 estrito + ESLint (config-expo) + Vitest + openapi-typescript.

## Como medi (e o que NÃO medi)
| Superfície | Como | Status |
|---|---|---|
| Web (Chrome 64-bit, build de produção `expo export`) | Playwright-core dirigindo o Chrome instalado: viewports 390×844 (toque, CPU 1× e 4× mais lenta), 1024×700, 1600×900 | **Medido** |
| Android / iOS reais | — | **NÃO verificado**: não há aparelho, emulador nem adb nesta máquina |
| Bundle nativo | `npx expo export --platform android` | Compilou (apenas bundle; não executou) |

Os números abaixo são de *web em Chrome*. Em celular de verdade a fluidez do RN nativo precisa ser medida; o CPU 4× só aproxima um aparelho intermediário.

## Resultados (40 alunos × 12 avaliações + média/faltas/freq. = 600 células)
| Cenário | Montagem inicial | Rolagem horiz. (frame mediano / p95) | Rolagem vert. | Abrir editor (1 toque) | Digitar + Enter → próxima célula |
|---|---|---|---|---|---|
| 390 px, CPU 1× | 376 ms | 7,0 / ~7,3 ms | 6,9 ms | ~107 ms | ~30 ms |
| 390 px, CPU 4× | 596 ms | 6,6 / ~8 ms | 6,9 ms | ~97 ms | ~60–90 ms |
| 1024 px (janela) | 336 ms | 6,9 / ~7,3 ms | 6,9 ms | ~72 ms | ~25–60 ms |
| 1600 px (web largo) | 343 ms | sem rolagem (colunas se esticam) | 6,9 ms | ~104 ms | ~40–60 ms |

Frame ~6,9 ms = o ritmo do monitor virtual: nenhum frame perdido. (Tempos de teclado incluem a latência do Playwright.)

## Viabilidade dos itens pedidos
- **Coluna do aluno fixa na rolagem horizontal:** funciona (nome parado; cabeçalho acompanha o corpo por `scrollTo`). Implementação: cabeçalho (rolagem desligada, sincronizado) + vertical contendo [coluna fixa | ScrollView horizontal]. Funciona igual em RN nativo, mas a sincronização por `onScroll` só foi comprovada na web; em nativo pode haver 1 frame de atraso no cabeçalho — verificar em aparelho.
- **Célula editável com 1 toque:** funciona. Só a célula ativa monta um `TextInput` (480 inputs permanentes seriam pesados no nativo). Enter confirma e passa ao aluno de baixo; valor inválido (ex.: "11") mostra mensagem e mantém a célula aberta.
- **Teclado numérico:** na web o input sai com `inputmode=decimal` (celular abre teclado numérico). No nativo `decimal-pad` foi configurado mas **não testado**. Risco conhecido: o `decimal-pad` do iOS **não tem tecla de vírgula em alguns idiomas/regiões** e não tem "Próximo"/Enter confiável; do Android depende do teclado do fabricante. A aceitar "7,5" e "7.5" mitiga.
- **Destaque sem depender de cor:** linha com fundo diferente + texto "abaixo da média"/"faltas demais" no nome + marcador ▼ no número, além da cor semântica.
- **Sem virtualização:** 600 células renderizadas de uma vez sem problema. Turmas maiores (ex.: 60 × 20) merecem teste antes de decidir por virtualização.

## O que falhou / limitações encontradas
1. `eslint-plugin-import` (via `eslint-config-expo`) não carrega o resolver com TypeScript 6: as regras `import/*` que dependem de resolução foram desligadas (o `tsc` já valida imports e o alias `@/`).
2. `babel-preset-expo` precisou ser instalado como devDependency explícita (ficava aninhado em `expo/node_modules` e o Metro falhava). `.npmrc` com `legacy-peer-deps=true` porque `openapi-typescript` exige TypeScript 5 como peer.
3. Teclado/acessibilidade nativos, gesto de rolagem em dedo real, memória e bateria: **não medidos**.
4. `api.json` não foi gerado (backend não estava em execução e exige PostgreSQL); o script `gen:api` está pronto.

## Conclusão objetiva
**Expo + react-native-web serve para o mapão** no que foi medido: 600 células fluidas, coluna fixa, edição com um toque e teclado numérico funcionaram em celular estreito emulado, janela desktop e web largo, **com uma única base de código**. Não há evidência, até aqui, para separar web (secretaria/direção) do app RN (professor). **Ressalva obrigatória:** a conclusão só vale para web; antes de dar a stack por decidida, testar em um Android intermediário real e um iPhone (rolagem fixa, teclado numérico, vírgula decimal) e mostrar a um professor. Se o teclado numérico do iOS falhar, a saída é um teclado numérico próprio (pad na tela), não trocar de stack.

## Banco local offline: expo-sqlite vs. alternativa
Teste (`/prototipo-sqlite`, web/Chrome, wasm): abrir 40 ms; gravar 480 células em 1 transação 104 ms; ler 480 em 4 ms; 100 atualizações avulsas 566 ms (~5,7 ms cada; aceitável por toque, mas lotes devem usar transação). Executou sem erro.
- **Recomendação provisória: `expo-sqlite`.** É oficial do SDK (versão casada com o Expo 58), tem suporte web por wasm (funcionou, exige `wasm` em `assetExts` e, em produção, cabeçalhos COOP/COEP), é SQL simples e atende a fila de sincronização (APP-06) sem dependência extra.
- WatermelonDB não foi testado: exige módulo nativo próprio/config extra, sem ganho demonstrado para o volume do professor (centenas de linhas).
- **NÃO verificado em Android/iOS** (sem aparelho). Sync não foi implementado (fica para a Fase 7).
- Decisão do dono aplicada: cache offline é apagado após 14 dias sem sincronizar (`cache_offline_dias`), a implementar na Fase 7.
