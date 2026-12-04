# Cobertura da API

Contrato: `api.json` (Swagger v1 gerado do backend em 2026-12-03) → `src/api/schema.d.ts` (`npm run gen:api`).

| Endpoint | Tela / uso | Tratamento de erros |
|---|---|---|
| GET `/api/v1/public/tema` | Antes do login: nome, logo, favicon, par de cores (Personalizado) | 404/sem nome = "escola não encontrada"; 429 mostra espera; sem rede = retry |
| GET `/api/v1/features` | Antes do login (2FA) e início da sessão (módulos ligados) | idem; erro na sessão = tela com retry |
| POST `/api/v1/auth/login` | `/login` | 401 mensagem do servidor; 403 (origem/inativo); 429 com tempo de espera (`Retry-After`); senha é limpa após falha |
| POST `/api/v1/auth/refresh` | Restauração silenciosa e renovação no 401 (um por vez) | 401/403 = sessão encerrada e login; rede/5xx ao abrir = "indisponível" com retry, refresh preservado |
| GET `/api/v1/auth/me` | Funções/escopos, nome, escola | 401 após refresh falho = login com aviso |
| POST `/api/v1/auth/logout` | Menu da conta → Sair | falha de rede: sai localmente |
| POST `/api/v1/auth/logout-all` | Menu da conta → Sair de todos os dispositivos | falha é mostrada (não finge que saiu) |
| GET `/api/v1/configuracoes` | Configurações efetivas (só Direção) | 403 não ocorre: só chamado para Diretor |

Não consumidos nesta fase (existem no contrato): `/auth/senha`, `/auth/2fa/*`, `/auth/recuperar-senha`, `/auth/redefinir-senha` (desligados até haver e-mail noreply).

## Fase 10
| Endpoint | Tela | Erros tratados |
|---|---|---|
| POST `/auth/recuperar-senha` | `/recuperar-senha` (só com recurso ligado) | 429, rede; resposta igual sempre |
| POST `/auth/redefinir-senha` | `/redefinir-senha` | 422/404 (token inválido) em texto; 429 |
| POST `/auth/senha` | Troca obrigatória e Segurança da conta | 401 senha atual, 422 regra de senha |
| POST `/auth/2fa/iniciar`, `/confirmar`, `/desativar` | Segurança da conta | 401/403/409/422 |
| POST `/auth/login` com `codigoDoisFatores` | `/login` (passo do código) | `dois-fatores-requerido` abre o passo; demais erros genéricos |
| GET `/users`, POST `/users/{id}/redefinir-senha` | Direção → Usuários | 403, 404, 422; senha limpa após erro |
| GET `/auditoria` | Redefinições anteriores (assumido) | falha vira lista vazia |
