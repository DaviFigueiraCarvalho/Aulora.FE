# Endpoints pendentes

Nenhum contrato assumido na Fase 1 (nenhuma tela consome a API).

## Modelo de avaliação por período (definido pela escola)
- A escola define, por período (e série/segmento), a lista ordenada de componentes (ex.: Av1, Trabalho, Simulado, Av2). O professor só lança notas; não cria nem remove colunas.
- Média = média simples dos componentes lançados. A média também pode ser lançada direto, sem preencher componentes; ela prevalece e, apagada, volta ao cálculo.
- Precisa de: CRUD da configuração (admin da escola) e o mapão ler as colunas dela. Hoje o protótipo usa `AVALIACOES` fixo em `src/prototype/dados.ts`.

## Tema da escola (plano Personalizado) — ASSUMIDO
- **Feature**: identidade visual por escola (RNF-15/16/18). `ThemeProvider.definirEscola(TemaEscola)` já aplica sem recarregar.
- **Contrato assumido** (a confirmar no OpenAPI na fase 3): dentro de `GET /auth/me` (ou de `GET /api/v1/escola/tema`) devolver `{ nome, logoUrl, faviconUrl, corPrincipal, corDestaque }`, com cores `#RRGGBB`. Só no plano Personalizado; no Padrão vale o par de `EXPO_PUBLIC_COLOR_*`.
- **Erros**: par inválido é ignorado e cai no par do ambiente (aviso no log de desenvolvimento).
- **Telas dependentes**: todas (cores), cabeçalho (logo/nome), aba do navegador (favicon).
- **Estado**: confirmado = só o requisito (RNF-15/16); assumido = nomes dos campos e o endpoint.
