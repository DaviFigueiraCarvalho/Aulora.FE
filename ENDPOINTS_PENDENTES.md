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

## Fase 10 — Segurança
- **CONFIRMADO no OpenAPI**: `/auth/recuperar-senha` (202), `/auth/redefinir-senha` (token + novaSenha), `/auth/senha`, `/auth/2fa/iniciar|confirmar|desativar`, `/users/{id}/redefinir-senha` (novaSenha + motivo), `/features` (`recuperacaoSenha`, `doisFatores`). Login pede o código com 401 e `codigo = "dois-fatores-requerido"` (lido do backend).
- **ASSUMIDO — auditoria do reset**: `GET /api/v1/auditoria?entidade=User&acao=SenhaRedefinida` com filtro no cliente por `entidadeId`. A ação é registrada como evento de segurança (`RegistrarSegurancaAsync`); se não aparecer em `/auditoria` (e só em `/platform/auditoria/seguranca`), a Direção não verá o histórico. Pedido ao backend: filtro por `entidadeId` e inclusão dessas ações na auditoria da escola. Tela: Direção → Usuários.
- **ASSUMIDO — upload de logo/favicon pela direção**: não há endpoint (`POST /api/v1/escola/logo`, multipart, só PNG/JPEG/WebP, reprocessado no servidor, resposta com URL). Não implementado no cliente; só `erroDeLogo` (UX).
- **ASSUMIDO — token no link**: o e-mail deve apontar para `https://{escola}.{dominio}/redefinir-senha?token=...`.

## Fase 4 — Disciplinas, professores e carga horária da turma — ASSUMIDO
- **Feature**: enturmação de disciplinas e professores com carga horária (TUR do docx), no detalhe da turma. **Motivo**: o OpenAPI só tem `/disciplinas` (CRUD) e `/turmas`; não há vínculo turma × disciplina × professor.
- **Contrato assumido**: `GET /api/v1/turmas/{id}/disciplinas` → `[{ disciplinaId, disciplina, professorId, professor, cargaHoraria }]`; `PUT /api/v1/turmas/{id}/disciplinas` com `{ itens: [{ disciplinaId, professorId|null, cargaHoraria|null }] }` (substitui a lista) → mesma lista. Permissão: Secretaria, Diretor, TI. Erros: 404 turma, 409 (disciplina repetida, turma arquivada), 422.
- **Cliente**: `src/api/pendente/turmaDisciplinas.ts`. Com 404/405 a tela diz "Ainda não disponível no servidor" (sem dado falso). Lista de professores usa `GET /users?q=` (hoje só Diretor lê; assumido liberar à Secretaria ou criar `/professores`).
- **Confirmado × assumido**: confirmado = `/disciplinas` e `/users`; assumido = rotas `/turmas/{id}/disciplinas`.

## Fase 4 — Outros pontos assumidos
- **CPF do responsável na edição**: `ResponsavelResponse` devolve só o CPF mascarado, mas `ResponsavelRequest` pede `cpf`. Reenviar a lista após adicionar um responsável apagaria o CPF dos antigos. Pedido: aceitar `cpf` vazio como "manter" ou devolver `id` do responsável com PUT parcial.
- **Fechar/reabrir período** existe no contrato e fica para a fase de fechamento.

## Fase 5 — Professor
- **`GET /api/v1/disciplinas?q&page&pageSize&arquivado` — ASSUMIDO (não está no OpenAPI)**: usado em "Registrar aula" e na escolha da disciplina da turma. Pedido ao backend: `GET /turmas/{id}/disciplinas` já filtrado pelas disciplinas do professor logado, para ele não ver as que não leciona. Sem a rota, a tela mostra o erro com retry (sem lista falsa). Telas: Hoje, Turma.
- **Nomes de disciplina em `AulaResponse`**: a aula só traz `disciplinaId`; Hoje e Pendentes mostram só a turma. Pedido: `disciplinaNome` e `turmaNome` na aula do dia.
- **Média direta do período** (`PUT /avaliacoes/media-direta`) existe, mas não há leitura da média direta atual fora do mapão: a tela de notas não a oferece (Fase 6).
- **Quem reabre e quando**: o texto de período fechado cita Coordenação/Direção (reabertura exige motivo no backend); não há endpoint que diga o responsável nominal.

## Fase 6 — Mapão (observações de contrato, nada assumido)
- **Média direta × componentes**: o servidor grava a média direta como uma avaliação chamada "Média do período" (peso 1) e ela entra no cálculo como mais uma nota. A decisão do dono é "a direta prevalece; apagada, volta ao cálculo". Hoje, com componentes lançados, a direta é só mais um componente. O app esconde essa avaliação das colunas e a expõe como coluna Média; depende do nome fixo `Média do período` (`NOME_MEDIA_DIRETA`). Pedido: regra de prevalência no backend e um campo `mediaDireta` na célula do `/mapao`.
- **Mapão não traz as notas por avaliação**: o app lê `/avaliacoes` e `/avaliacoes/{id}/notas` (uma chamada por avaliação). Pedido: devolver `notas` por aluno na célula do `/mapao` quando `disciplinaId` vier.
- **Coordenação**: não pode lançar nem corrigir nem fechar no backend; o app só consulta. Reabrir é só Direção (o backend não aceita TI).
- **Lista de disciplinas da turma** vem do próprio `/mapao` (`disciplinas`, já no escopo do professor), sem usar a rota assumida `GET /disciplinas`.

## Fase 7 — Offline e sincronização
- **CONFIRMADO no OpenAPI/backend**: `POST /sync/lotes`, `GET /sync/avisos`, `GET /sync/turmas|alunos|avaliacoes` (delta com `proximoDesdeUtc` e `cacheDias`). Tipos de operação: Chamada, Nota, Conteudo.
- **ASSUMIDO — aulas no delta**: `GET /api/v1/sync/aulas?desde=` (aulas do professor, com `chamadaFeita`, `conteudo`, `horario`, turma e disciplina) e, junto, presenças da chamada feita. Sem isso o app só abre offline uma chamada que já foi vista online (cache da tela ou "aulas de hoje"). Telas: Hoje, Chamada, Pendentes. Não chamado; nada falso.
- **ASSUMIDO — mapão offline**: `/mapao` não está no delta; o mapão não abre sem rede. Pedido: incluir no delta ou permitir cache por `ETag`.
- **Pedido — nome de turma/disciplina e do aluno na resposta de `/sync/avisos`** (hoje só `alvoId` e `matriculaId`): o aviso de outro aparelho aparece com texto genérico ("Nota", "Chamada").
- **Pedido — operações offline para desfazer nota, média direta e correção da gestão**: só existem online; no celular sem rede o botão "Desfazer nota" some.
- **Pedido — `ClientUpdatedAtUtc` com o relógio**: o servidor já rejeita relógio adiantado (> 5 min). O app corrige a hora do lançamento pelo deslocamento medido na última resposta do servidor (`servidorEmUtc`); se nunca falou com o servidor naquela sessão, usa o relógio do aparelho.

## Fase 8 — Documentos, painel, usuários, assinatura, importação, pagamentos
Nada novo foi chamado fora do OpenAPI. Pedidos e lacunas (confirmado × assumido):
- **CONFIRMADO**: todos os endpoints listados em `API_COVERAGE.md` (Fase 8) existem no `api.json`.
- **Painel — época de fechamento**: o prompt pede a ata de resultados finais em destaque "na época de fechamento", mas o `/painel` não informa isso e o cliente não pode calcular. Hoje a ata é atalho secundário. Pedido: campo `epocaFechamento` (bool) no `PainelResponse`. Tela: Painel.
- **Pagamentos — nome do aluno**: `MensalidadeResponse` só traz `alunoId`; o app busca o nome com `GET /alunos/{id}` (até 20 chamadas por página; traz CPF na resposta, que o app não usa). Pedido: `alunoNome` na mensalidade.
- **Configurações — restaurar o padrão**: não há "remover valor da escola"; o app envia o valor padrão como valor da escola (a origem passa a "escola"). Pedido: `DELETE /configuracoes/{chave}` ou `valor: null` = herdar. Tipos "lista/escolha" do prompt não existem no registro (`Texto|Inteiro|Booleano|Cor|Url`); tipo desconhecido aparece como texto.
- **Configurações — logo/favicon**: continuam URL https digitada (upload é a pendência da Fase 10).
- **Usuários — desativado por**: só `desativadoPorId`; o app busca o nome com `GET /users/{id}`. Pedido: `desativadoPorNome`. A edição mostra o escopo atual como "Turma nº 12 (atual)" porque `FuncaoEscopoDto` só tem o id; pedido: nome do escopo.
- **Auditoria**: `/auditoria` exige Diretor (TI recebe 403 com mensagem; o item de menu continua visível para a Direção/TI porque o perfil é o mesmo).
- **Minha assinatura**: "link de pagamento" = `pixCopiaECola` da fatura aberta (não há URL de checkout).
- **Importação**: o contrato não devolve o relatório como arquivo; o app lista as linhas com erro na tela. Os modelos de CSV (colunas) vêm do texto do controller, escritos em `regras.ts` (`ROTULO_IMPORTACAO`); pedido: `GET /importacoes/{tipo}/modelo`.
