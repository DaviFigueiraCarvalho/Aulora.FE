# Endpoints pendentes

Nenhum contrato assumido na Fase 1 (nenhuma tela consome a API).

## Modelo de avaliação por período (definido pela escola)
- A escola define, por período (e série/segmento), a lista ordenada de componentes (ex.: Av1, Trabalho, Simulado, Av2). O professor só lança notas; não cria nem remove colunas.
- Média = média simples dos componentes lançados. A média também pode ser lançada direto, sem preencher componentes; ela prevalece e, apagada, volta ao cálculo.
- Precisa de: CRUD da configuração (admin da escola) e o mapão ler as colunas dela. Hoje o protótipo usa `AVALIACOES` fixo em `src/prototype/dados.ts`.

## Tema da escola — CONFIRMADO na Fase 3
`GET /api/v1/public/tema?escola=` devolve `{ nome, logoUrl, faviconUrl, corPrincipal, corDestaque, personalizado }`; o cliente já o consome (`src/api/publico.ts`). Sem pendência.

## Configurações efetivas para todos os perfis — ASSUMIDO
- **Feature**: terminologia (bimestre/trimestre, rótulos), nota máxima, frequência mínima etc. disponíveis a professor/secretaria/coordenação (`useConfig`).
- **Motivo**: `GET /api/v1/configuracoes` exige a função Diretor (`RequerFuncao`), e o registro não tem chave de terminologia. Hoje só a Direção recebe valores; os demais veem `undefined`.
- **Contrato assumido**: `GET /api/v1/configuracoes/efetivas` (qualquer usuário autenticado da escola) → `[{ chave, valor }]` somente com chaves marcadas como públicas; mais chaves de terminologia (`termo.periodo`: "Bimestre"/"Trimestre"...).
- **Erros**: 401, 403. **Telas dependentes**: mapão, chamada, notas, cabeçalhos de período. **Requisito**: Princípio de Configuração (terminologia vem da configuração).
- **Estado**: confirmado = o registro existe e só a Direção lê; assumido = rota `/efetivas` e chaves de terminologia. Nada chamado ainda (sem fallback silencioso).

## Módulos do núcleo por plano — ASSUMIDO
`/features` só traz `financeiro`, `portal`, `biblioteca`, `conselho_classe`. `useCapacidade` trata o que não aparece ali como ligado (núcleo). Se o plano Padrão tiver de desligar outro módulo (ex.: importação), o backend precisa expor a chave `modulo.*`.

## Modelo de avaliação por período (definido pela escola)
- A escola define, por período (e série/segmento), a lista ordenada de componentes (ex.: Av1, Trabalho, Simulado, Av2). O professor só lança notas; não cria nem remove colunas.
- Média = média simples dos componentes lançados. A média também pode ser lançada direto, sem preencher componentes; ela prevalece e, apagada, volta ao cálculo.
- Precisa de: CRUD da configuração (admin da escola) e o mapão ler as colunas dela. Hoje o protótipo usa `AVALIACOES` fixo em `src/prototype/dados.ts`.
