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

## Fase 10 — Segurança do cliente e fluxos de e-mail (desligados)
| Item | Estado | Verificado |
|---|---|---|
| Recuperar senha (`/recuperar-senha`), nova senha por token (`/redefinir-senha`) | Feito, atrás de `features.recuperacaoSenha` (invisível e inacessível por URL desligado) | Teste de guarda; telas NÃO vistas |
| 2FA: passo de código no login (reage a `dois-fatores-requerido`), ativar com QR + códigos de recuperação uma vez, desativar com senha+código (`/seguranca`) | Feito, atrás de `features.doisFatores` | typecheck/lint; contra servidor NÃO |
| Login com recuperação desligada | Orientação: procurar a direção (direção: o suporte) | — |
| Troca de senha provisória obrigatória (`trocarSenha`) e troca voluntária | Feito | — |
| Direção → Usuários → Redefinir senha (motivo obrigatório, senha limpa após enviar, últimas redefinições da auditoria) | Feito | Filtro de auditoria assumido (ver pendentes) |
| Cache offline cifrado: **SQLCipher via expo-sqlite + chave no SecureStore** (`src/seguranca/cofre.ts`), apagado no logout/sessão encerrada e após 14 dias (`EXPO_PUBLIC_CACHE_OFFLINE_DIAS`) | Infraestrutura pronta; ainda sem dado de aluno (Fase 7 deve abrir bancos por `abrirBancoCifrado`). Web não persiste nada | Lógica testada; aparelho NÃO |
| Véu de privacidade na troca de apps; bloqueio de captura em Segurança e Usuários | Feito | aparelho NÃO |
| CSP/cabeçalhos (`public/_headers`, nginx), `docs/seguranca-web.md`; ESLint sem HTML cru/console; CI com `npm audit` e Dependabot | Feito | NÃO servido em host real |
| Validação de logo (sem SVG) | Função + teste; sem tela/endpoint | — |
Dependências novas: `expo-crypto` (bytes aleatórios para a chave do cofre), `expo-screen-capture` (bloqueio de captura), `qrcode-generator` (QR local, sem rede; ~20 KB, sem dependências). Veja `FRONTEND_SECURITY_CHECKLIST.md`.
Validações: typecheck, lint, 67 testes, export web (com `_headers`) e bundle Android. Nativo NÃO executado.

## Fase 4 — Secretaria: alunos, matrículas, turmas e calendário
| Item | Estado | Verificado |
|---|---|---|
| Alunos: lista paginada (busca, situação), ficha, criar/editar com validação UX (CPF, data), exportar; CPF mascarado na lista, inteiro só na ficha sob demanda (botão, só quem gere) | Feito | typecheck, lint, testes das regras; telas NÃO vistas (sem API com banco) |
| Matrículas: nova matrícula, por turma (remanejar, cancelar), aviso de vaga esgotada/débito e liberação com motivo (só Direção/TI; Secretaria é orientada) | Feito | Testes de 409/permissão (regras); fluxo contra servidor NÃO |
| Turmas: lista por ano (tabela no web, cartões no celular), nova com pré-visualização do nome, lote, copiar do ano anterior, editar, arquivar/reativar, remanejamento com explicação sobre notas e faltas, exportar; Coordenação só consulta | Feito | idem |
| Disciplinas/professores/carga horária da turma | Chamada real isolada em `src/api/pendente` (contrato pendente) | NÃO (rota inexistente) |
| Calendário: esquemas por ano e série/segmento, períodos com datas e peso, regra e mínimos, efeito em uma frase antes de salvar, aviso de documentos emitidos | Feito (criar, ver, editar regra, incluir/editar período) | testes de validação de períodos e do resumo |
Validações: typecheck, lint, 76 testes, `expo export` web e android (bundle). Nativo e inspeção visual NÃO executados. `critique/polish/adapt/harden` aplicados por revisão de código (estados vazio/erro/carregando em toda lista, alvos ≥ 44 px, rótulos de acessibilidade, erros por campo), sem passagem visual.
Sem dependências novas.

## Fase 5 — Professor: início, chamada, notas e conteúdo
| Item | Estado | Verificado |
|---|---|---|
| Hoje: aulas do dia, próxima chamada em destaque com um botão, registrar aula, "Sem aula hoje" | Feito | typecheck/lint/build; tela NÃO vista (sem API) |
| Chamada: todos presentes, toque na falta, atraso/justificativa em "Mais", resumo fixo, confirmar uma vez, correção da chamada feita, conteúdo e atividade | Feito | testes do fluxo (35 alunos); NÃO vista |
| Notas: avaliações da escola por disciplina/período, lote com teclado que avança, nota única, prévia da média (`src/domain`), desfazer com motivo, período fechado com motivo e quem reabre | Feito | testes de lote, prévia e período; NÃO vista |
| Pendentes: aulas sem chamada nos últimos 30 dias | Feito | idem |
| `src/domain/media.ts`: espelho de `CalculadoraMedia` com os mesmos casos do backend | Feito | 27 testes |
| `src/escrita/enviar.ts`: ponto único de envio com GUID de cliente (Fase 7 pluga a fila) | Feito | 3 testes |
Metas de UX (30 s / 2 toques): NÃO medidas (ver `GAPS.md`). Validações: typecheck, lint, 118 testes, `expo export` web e android (bundle). Nativo NÃO executado. Sem dependências novas.

## Fase 6 — Mapão real e fechamento de período
| Item | Estado | Verificado |
|---|---|---|
| Mapão real (`src/mapao`): `GET /mapao` consolidado (todas as páginas), avaliações e notas por disciplina; colunas = avaliações da escola + média + faltas + frequência + situação; visão "todas as disciplinas" (média e frequência de cada uma) | Feito | typecheck, lint, 123 testes; tela NÃO vista (sem API com banco) |
| Edição inline: nota (professor: `PUT /avaliacoes/{id}/notas/{matriculaId}`), média direta (`PUT /avaliacoes/media-direta`), correção da gestão com motivo (`.../gestao`), apagar = desfazer com motivo; valor mostrado só muda quando o servidor responde (sem otimismo; célula mostra "salvando…") | Feito | Regras testadas; fluxo contra servidor NÃO |
| Web: setas, Tab/Shift+Tab e Enter navegam como planilha; celular: nome fixo, rolagem horizontal, um toque abre a célula | Feito | Teclado NÃO exercitado em navegador |
| Virtualização: só as linhas visíveis (+folga) são montadas, altura fixa | Feito | Função `janela` testada; desempenho NÃO medido |
| Destaque (MAP-07): flags do servidor, em texto ("Abaixo da média", "Faltas acima do limite", "abaixo", "faltas demais"), nunca só cor | Feito | Teste |
| Visões por perfil: professor (escopo do servidor), coordenação (só consulta), secretaria/direção (correção com motivo, fechamento); troca de turma/disciplina/período mantém o dado anterior e a rolagem enquanto carrega | Feito | Teste de modo por perfil |
| Fechar período (confirmação diz o que trava), reabrir (só Direção, motivo obrigatório); célula travada explica o motivo ao toque | Feito | Teste do bloqueio; contra servidor NÃO |
| Exportação PDF/Excel (`GET /exportacoes/mapao`): web baixa; nativo grava no cache e abre a folha de compartilhar | Feito | Export web e bundle Android compilam; compartilhar em aparelho NÃO |
| Cache por consulta (`src/mapao/cache.ts`), invalidado por turma após cada escrita e limpo no logout | Feito | Teste |
| `src/prototype/` e rotas `/prototipo`, `/prototipo-sqlite`, `/diario` removidos | Feito | busca |
Dependências novas: `expo-file-system` e `expo-sharing` (entregar PDF/Excel binário no nativo; sem elas só dava para compartilhar texto).
Validações: typecheck, lint, 123 testes, `expo export` web e android (bundle). Nativo e inspeção visual NÃO executados. RNF-08 (lista da turma em ≤ 2 s) NÃO medido: sem API com banco para o throttling.
