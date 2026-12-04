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

## Fase 4 — Secretaria (alunos, matrículas, turmas, calendário)
| Endpoint | Tela | Erros tratados |
|---|---|---|
| GET/POST `/alunos`, GET/PUT `/alunos/{id}`, GET `/alunos/exportar` | Secretaria → Alunos (lista, ficha, formulário, exportar) | 403 (botões ocultos + mensagem), 404, 409/422 no campo (CPF, nome, data) ou na ação |
| GET `/anos-letivos`, GET `/series`, GET `/segmentos` | Seletores (SmartSelect) | erro com retry |
| GET/POST `/turmas`, GET/PUT `/turmas/{id}`, POST `/turmas/lote`, `/turmas/copiar`, `/turmas/{id}/arquivar`, `/reativar`, GET `/turmas/exportar` | Secretaria e Coordenação → Turmas | 409 (rótulo duplicado) no campo; 403; 404 |
| GET `/turmas/{id}/alunos` | Turma e Matrículas | erro com retry |
| GET `/matriculas?alunoId=`, POST `/matriculas`, POST `/matriculas/{id}/remanejar`, `/cancelar` | Ficha do aluno, Matrículas, Turma | 409 `turma-lotada` e `aluno-com-debito` (painel de liberação com motivo; só Direção/TI libera), 409 já matriculado, 403 |
| GET/POST `/esquemas-periodos`, GET/PUT `/esquemas-periodos/{id}`, POST/PUT `.../periodos` | Secretaria → Calendário | 409/422 no campo ou na ação |
Não consumidos nesta fase: `fechar`/`reabrir` período (fechamento, coordenação), `/matriculas` lista geral, `/sync/*` (fase 7), `/alunos/{id}/desempenho`.
Contrato pendente (chamada real isolada): `GET/PUT /turmas/{id}/disciplinas`, ver `ENDPOINTS_PENDENTES.md`.

## Fase 5 — Professor
| Endpoint | Tela | Erros tratados |
|---|---|---|
| GET `/aulas/do-dia`, GET `/aulas` (de/ate/turmaId) | Hoje, Pendentes, Chamada (acha a aula) | erro com retry; vazio "Sem aula hoje" |
| POST `/aulas` | Hoje → Registrar aula | 404/409/422 na ação |
| PUT `/aulas/{id}` | Chamada (conteúdo e atividade) | 409/422 na ação |
| GET/PUT `/aulas/{id}/chamada` | Chamada (envio via `enviarEscrita`) | 409/422 de período fechado vira orientação (quem reabre); 403; sem rede desliga o envio |
| GET `/aulas/resumo` | Turma (aulas dadas × previstas) | erro com retry |
| GET `/avaliacoes`, GET `/avaliacoes/{id}/notas` | Turma, Notas | erro com retry |
| PUT `/avaliacoes/{id}/notas` (lote), POST `/avaliacoes/{id}/notas/{matriculaId}/desfazer` | Notas (via `enviarEscrita`) | 409 (versão/período fechado) e 422 na ação; valores inválidos bloqueados antes |
| GET `/turmas`, `/turmas/{id}`, `/turmas/{id}/alunos`, GET `/esquemas-periodos`, `/esquemas-periodos/{id}` | Turmas, Turma, Notas | erro com retry |
Não consumidos: `PUT /avaliacoes/{id}/notas/{matriculaId}` (o lote cobre também a nota única), `/notas/{matriculaId}/gestao` (Coordenação), `PUT /avaliacoes/media-direta` (mapão, Fase 6), `POST/PUT /avaliacoes` (a escola define as colunas), `/mapao`, `/sync/*` (Fase 7). Contrato pendente reaproveitado: `GET /disciplinas` (ver pendentes).

## Fase 6 — Mapão e fechamento
| Endpoint | Tela | Erros tratados |
|---|---|---|
| GET `/mapao` (todas as páginas de 100) | Mapão (professor, coordenação, secretaria, direção) | 403/404/422 com retry; sem conexão |
| GET `/avaliacoes`, GET `/avaliacoes/{id}/notas` | Mapão (uma disciplina) | idem |
| PUT `/avaliacoes/{id}/notas/{matriculaId}` | Mapão, célula de avaliação (professor) | 409 (versão/período fechado → orientação), 422 por célula |
| PUT `/avaliacoes/media-direta` | Mapão, coluna Média (professor) | idem |
| PUT `/avaliacoes/{id}/notas/{matriculaId}/gestao` | Mapão (secretaria/direção, com motivo) | 403/409/422 no diálogo |
| POST `/avaliacoes/{id}/notas/{matriculaId}/desfazer` | Mapão (célula esvaziada, com motivo) | 409/422 no diálogo |
| POST `/esquemas-periodos/{id}/periodos/{periodoId}/fechar` e `/reabrir` | Mapão (barra do período) | 403/409/422 viram aviso |
| GET `/exportacoes/mapao?formato=Pdf|Xlsx` | Mapão (PDF/Excel) | erro em aviso |
| GET `/turmas/{id}`, `/esquemas-periodos` | Mapão (esquema e períodos da turma) | retry |
Não consumidos: `GET /resultados-periodo` (o `/mapao` já traz média e situação).

## Fase 7 — Offline e sincronização (`src/api/sync.ts`, `src/offline/motor.ts`)
| Endpoint | Uso | Erros |
|---|---|---|
| POST `/sync/lotes` | Envio da fila (≤ 200 itens, idempotente por GUID do cliente); resultado por item: Aceito/Duplicado (sai da fila), Conflito, Rejeitado | rede/5xx/429/401/403: itens voltam a pendente com backoff (2 s … 5 min); 400: idem, com o texto do servidor; nunca descarta |
| GET `/sync/avisos` | Conflitos do próprio usuário (inclusive de outro aparelho) viram aviso em Pendentes | rede: tenta no próximo ciclo |
| GET `/sync/turmas`, `/sync/alunos`, `/sync/avaliacoes` | Delta (`desde` = cursor guardado); cache cifrado no aparelho; cursor só avança após gravar | idem |
Não consumido: `cacheDias` da resposta (o prazo de 14 dias vem de `EXPO_PUBLIC_CACHE_OFFLINE_DIAS`).

## Fase 8 — Documentos, painel, usuários, assinatura, configurações, importação, pagamentos
| Endpoint | Tela / uso | Tratamento de erros |
|---|---|---|
| GET `/painel?anoLetivoId` | Painel da secretaria: total, alunos por turma e por turno (nada calculado aqui) | erro com retry; 403 mensagem do servidor |
| POST `/documentos` | Emitir os 7 tipos; prévia do conteúdo congelado | 422 (regra: ex. transferência exige aluno Transferido) mostrada na tela; 403/404 idem |
| GET `/documentos`, `/documentos/{id}` | Histórico de emitidos (filtro por tipo) e prévia | erro com retry |
| GET `/documentos/{id}/pdf` | Web: baixa (e imprime pelo navegador); nativo: folha de compartilhar | toast com a mensagem do erro |
| GET/POST/PUT `/users`, `/users/{id}`; POST `.../desativar`, `.../reativar`, `.../redefinir-senha` | Direção/TI: lista de ativos/desativados com autor e data, criar, editar funções, desativar com motivo, reativar, redefinir senha. Sem excluir | 403 (camada), 409, 422 por campo ou geral; senha limpa após envio |
| GET `/auditoria` | Direção: lista paginada com filtros (busca, entidade, ação, datas); antes/depois sob demanda | erro com retry; 403 (TI não lê) |
| GET `/cobranca/assinatura`, `/cobranca/faturas` | Minha assinatura (Direção): plano, situação, vencimento, faturas, Pix copia e cola, aviso de atraso/somente leitura | 404 = "sem assinatura"; erro com retry |
| GET/PUT `/configuracoes` | Configurações da escola, uma tela dirigida pelo registro (tipo, limites, origem, editável); só envia o que mudou | 422 mapeado ao campo quando a mensagem começa por `chave:`; senão erro geral |
| POST `/importacoes/{tipo}?simular` | Importação CSV: simular, depois confirmar; erros por linha | 413/422 mostrados; linhas boas gravadas na confirmação |
| GET `/exportacoes/escola` | Exportar todos os dados (zip), só Direção/TI | toast com o erro |
| GET/POST `/pagamentos`, POST `/pagamentos/{id}/pagar` | Lista com filtro, lançar mensalidade, registrar pagamento (módulo financeiro) | 409/422 no diálogo |
Reaproveitados: `/alunos`, `/turmas`, `/segmentos`, `/series`, `/disciplinas`, `/esquemas-periodos` (seletores).
