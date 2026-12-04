# Gaps e padrões aplicados (Fase 1)

1. **Cor de destaque #FFFFFF (decisão do dono) é branca.** Sobre superfícies claras não tem contraste (1:1). Aplicado: o destaque só é usado como preenchimento sobre a cor principal (chip ativo no topo, texto escuro por contraste); para traço/texto sobre superfície clara, `destaqueTraco` usa o tom principal escurecido, com aviso no log de dev. Se o dono quiser um destaque cromático (ex.: âmbar), basta trocar `EXPO_PUBLIC_COLOR_ACCENT`. **Pendente: confirmar com o dono se branco é intencional.**
2. `.env.example` pedia par "distinto e não genérico, escolhido por design"; a decisão do dono (#087F83 / #FFFFFF) prevaleceu.
3. `api.json` e `src/api/schema.d.ts` **não gerados**: backend fora do ar (precisa PostgreSQL). `gen:api` pronto; gerar quando a API subir.
4. Android/iOS: sem aparelho/emulador. Bundle Android compilou, nada executou. Medições são de web (Chrome).
5. NativeWind instalado e configurado (babel/metro/tailwind/global.css), mas as telas do protótipo usam `StyleSheet` com tokens; NativeWind entra nas fases seguintes. Sem `className` ainda.
6. `PRODUCT.md`/`DESIGN.md` não criados (a Fase 2 os cria, por `init` e `document`). `critique/polish/adapt/harden` formais não rodados com esses arquivos ausentes; houve uma rodada de inspeção em 4 viewports e uma de correções (ver `docs/decisoes.md`), e `harden` coberto no básico (valor inválido, foco, rótulos).
7. Fonte: sistema (sem fonte própria); decisão de tipografia fica para a Fase 2.
8. Modo escuro: tokens existem e têm teste de contraste, mas a tela só foi inspecionada visualmente no modo claro.
9. Lint: regras `import/*` dependentes de resolver desligadas (incompatível com TypeScript 6).
10. Sem Filetree completa: só pastas usadas (`app`, `src/theme`, `src/prototype`, `src/api`(vazia), `docs`).
11. `.git` pré-existente em `Aulora.App`; nada commitado.
12. Valores de domínio no protótipo (nota 10, média 6, freq. 75%, 1 casa) vêm das decisões do dono e estão fixos só em `src/prototype/calculo.ts` (descartável); no real virão da API.

# Gaps e padrões aplicados (Fase 2)

1. **Stack não confirmada** em aparelho real (pré-condição da fase): seguimos por ordem do dono; registrado em `FRONTEND_STATUS.md`.
2. `PRODUCT.md` foi **inferido** dos documentos (a entrevista do `init` não pôde ser respondida numa execução automática). Confirmar com o dono.
3. `DESIGN.md` sem arquivo-sidecar de tokens do impeccable (só o documento); gerar com `impeccable document` interativo se precisar do painel live.
4. **Tema da escola**: `definirEscola` está pronto e testado, mas nada o alimenta; o contrato (logo, nome, favicon, par de cores) é assumido em `ENDPOINTS_PENDENTES.md` e liga na fase 3.
5. **BannerOffline** é só apresentação: a detecção de rede (e a contagem de pendentes) vem na fase 7.
6. **Select**: é o `SmartSelect` do ICR (decisão registrada); ele dimensiona por `flex-basis`, então em coluna precisa de um contêiner em linha (documentado na galeria).
7. **Fonte**: sistema (sem fonte própria nem download); decisão deliberada para tarefa em celular de entrada. Sem logo.
8. Destaque `#FFFFFF` (decisão do dono) continua branco: só preenche sobre a principal; como traço usa `destaqueTraco`. Confirmar se é intencional.
9. **Contraste**: o teste achou e corrigimos a principal usada como texto (novo `principalTexto`) e o texto do botão primário no escuro durante hover/pressed.
10. `theme/contraste.ts` contém os polos `#000000`/`#ffffff` do cálculo; é parte do tema, não de telas.
11. Acessibilidade verificada só em código/web; leitor de tela, `accessibilityLiveRegion` no nativo e fonte ajustável precisam de aparelho. Em web a fonte é px fixo (não acompanha a escala do navegador).
12. Sem testes de renderização de componente (sem React Native Testing Library, para não somar dependência): os testes cobrem as cores/estados (funções puras) e a lógica de tema.

# Gaps e padrões aplicados (Fase 3)

1. **Rotas por pasta real, não grupos `(perfil)`**: grupos de perfis diferentes colidem em `/` e `/turmas`. Ficou `app/professor|secretaria|coordenacao|direcao`. `login`/`escola` ficaram na raiz de `app/` (grupo `(auth)` quebrava `Stack.Protected`: o nome `(auth)/login` não casa com a rota).
2. **Seções futuras** de secretaria/coordenação/direção usam UMA rota dinâmica `[secao]` por perfil, guiada por `src/shell/navegacao.ts`, em vez de um arquivo por tela. Cada fase troca a seção pela tela real.
3. **Configurações para não-Direção** não existem no contrato (ver `ENDPOINTS_PENDENTES.md`). `useConfig` devolve `undefined` e nenhuma tela usa terminologia fixa ainda.
4. **Perfil inicial** = função mais alta (Direção > Coordenação > Secretaria > Professor); quem acumula funções troca em Conta → "Entrar como". Decidir se no celular o professor deve ser o padrão.
5. **AdminPlataforma** não usa este app (é o Aulora.Admin): vê aviso e "Sair".
6. **Recuperação de senha e 2FA**: desligados no servidor. O login mostra o campo do código só se `features.doisFatores`; não há telas de ativação nem de recuperação. **Passkey/link mágico**: gap documentado.
7. **Biometria** só em código/bundle: nunca exercitada em aparelho. Bloqueia ao abrir e após 30 s em segundo plano.
8. **Verificação visual**: só a moldura de entrada (celular 500 px e web 1400 px, escuro) com API falsa que respondia 401; shell por perfil, menu, login com tema da escola e modo claro NÃO foram vistos em tela (sem API com banco). A tela de erro no 390 px aparentou recorte porque o Chrome headless usa no mínimo 500 px.
9. **Web local**: restauração tenta o cookie; sem API a tela mostra "Sem conexão com o servidor" em vez do código da escola. Cookie `Secure` + `SameSite`: em produção o app e a API precisam do mesmo domínio base (`api.{dominio}`).
10. Dependências novas: `expo-secure-store` (refresh no Keychain/Keystore), `expo-local-authentication` (biometria), `@react-native-community/netinfo` (indicador de offline).
11. `api.json` gerado subindo a API em Development sem banco (`Database__ApplyMigrationsOnStartup=false`).
12. `useCapacidade` e `/features` sem token (`auth:false`): a escola vem do código/subdomínio.

# Gaps e padrões aplicados (Fase 10)

1. **Cache offline ainda sem dado**: o cofre (SQLCipher + chave no SecureStore) está pronto, mas o cache offline do professor é da Fase 7; ela DEVE abrir bancos com `abrirBancoCifrado`. O banco de seleções (`aulora-selects.db`, só id/nome de listas) segue sem cifra e fora do `apagarCacheLocal`; avaliar se contém dado de aluno quando for alimentado.
2. **`useSQLCipher`** exige rebuild nativo (prebuild/EAS); em Expo Go não funciona. Não verificado em aparelho.
3. **Captura de tela**: iOS não bloqueia print; só gravação. Documentado no checklist.
4. **Passkey/jailbreak/pinagem**: fora do escopo; decisão futura.
5. **Dependabot**: o arquivo é compartilhado na raiz do repo; o backend deve acrescentar a entrada `nuget` no mesmo arquivo, sem sobrescrever.
6. **2FA no login** depende do código `dois-fatores-requerido` lido do backend; confirmar quando o recurso for ligado.
7. **Reset administrativo**: a Direção digita a senha provisória (não geramos aleatória no cliente para não somar polyfill de `crypto`); a entrega à pessoa é fora do sistema.
8. **Teste de XSS** é por varredura de código (React Native não interpreta HTML); sem teste de renderização (sem RNTL, decisão da Fase 2).
9. Telas novas não foram vistas no navegador/aparelho (sem API com banco); só typecheck, lint, testes e export.

# Gaps e padrões aplicados (Fase 4)

1. **Sem inspeção visual**: não há API com banco; as telas só passaram por typecheck, lint, testes e bundle (web e Android). Fazer uma rodada em 390 px e 1400 px quando houver servidor.
2. **Navegação interna por estado** (lista → ficha → formulário) dentro da rota da seção; o botão voltar do Android sai da seção em vez de voltar à lista. Migrar para rotas aninhadas se incomodar.
3. **Enturmação de disciplinas/professores/carga horária** sem endpoint: contrato pendente (ver `ENDPOINTS_PENDENTES.md`).
4. **Lista de matrículas** não traz nome do aluno nem da turma (`MatriculaResponse` só tem ids): a tela de Matrículas é organizada por turma (`/turmas/{id}/alunos`) e a ficha do aluno resolve o nome da turma por `GET /turmas/{id}`.
5. **Exportação**: web baixa o arquivo; no celular abre a folha de compartilhar com o texto (sem `expo-file-system`/`expo-sharing`, para não somar dependência). Trocar se o volume for grande.
6. **Liberação de vaga/débito**: o servidor só aceita Direção/TI; a Secretaria vê a explicação e é orientada a pedir a liberação (não há fluxo de pedido no contrato).
7. **CPF dos responsáveis** na edição: ver pendência em `ENDPOINTS_PENDENTES.md`.
8. **Média mínima e frequência mínima** do esquema: campo vazio = padrão da escola (o servidor decide); nenhum 6 ou 75 no código.
9. **Fechar/reabrir período** fica para a fase de fechamento. Esquemas não têm exclusão no contrato.
10. **Cadastro de ano letivo, séries e segmentos** não tem tela nesta fase (só leitura nos seletores); `POST /anos-letivos` está no cliente, sem tela.
11. **Testes**: regras puras (CPF, datas, nome da turma, períodos, resumo, 409/422 por campo/ação, permissão secretaria × professor). Sem testes de renderização (sem RNTL, decisão da Fase 2). Teste de segurança "sem CSV no cliente" agora ignora `salvarArquivo`, que só repassa o arquivo gerado pelo servidor.

# Gaps e padrões aplicados (Fase 5)

1. **Metas de UX NÃO medidas** (chamada de 35 alunos < 30 s; nota em ≤ 2 toques): sem emulador/dispositivo e sem API com banco. Por desenho: chamada = 0 toques para presentes + 1 por falta + 1 confirmar; nota = tocar o campo, digitar, o teclado avança sozinho; salvar em lote = 1 toque. Medir com professor é pendência.
2. **Telas não vistas**: rotas autenticadas do professor só foram compiladas (typecheck, lint, 118 testes, export web e bundle Android). `critique/polish/adapt/harden` aplicados por revisão de código (alvos ≥ 44 px, rótulos, erro por campo, vazio/erro/carregando/sem rede, safe area no rodapé), sem passagem visual. iOS: o teclado decimal não tem tecla "próximo"; o botão "Próximo" no rodapé cobre.
3. **Avaliações são definidas pela escola** (decisão do dono): o professor não cria coluna. Sem avaliação no período, a tela explica e manda falar com a coordenação. O backend ainda permite `POST /avaliacoes` ao professor; o app não usa.
4. **Apagar nota** = "Desfazer nota" com motivo (o contrato não aceita valor vazio). Campo vazio não envia nada.
5. **Casas da prévia** vêm de `EXPO_PUBLIC_NOTA_CASAS` (padrão 1, decisão do dono); regra, mínimos e pesos vêm do esquema da API. O esquema da turma é escolhido por série, depois segmento, depois geral do ano (`esquemaDaTurma`); confirmar com o backend se é a mesma regra.
6. **Alunos da chamada/notas**: matrículas sem `fim` em `/turmas/{id}/alunos`. Confirmar se o backend já devolve só as ativas.
7. **Chamada nova**: envia todos os registros (presentes inclusive). Chamada já feita abre com o que o servidor guardou e aceita motivo opcional da correção.
8. **Fila offline**: todo envio passa por `enviarEscrita` (GUID de cliente em `id`, tipos Chamada/Nota/Conteudo = `TipoOperacaoSync`); a Fase 7 liga `ligarDespacho`. O banner de rede agora diz que lançar precisa de internet.
9. **Dependências**: nenhuma nova (`expo-crypto` já existia; usado para o GUID).
10. Rotas internas (`aula/[id]`, `turma/[id]`, `notas/[id]`) usam `Href` com string porque os tipos de rotas gerados estão defasados até o próximo `expo start`.

# Gaps e padrões aplicados (Fase 6)

1. **Telas não vistas e desempenho não medido**: sem API com banco, o mapão só passou por typecheck, lint, testes e bundle (web e Android). RNF-08 (≤ 2 s) e o `critique/polish/adapt/harden` visual ficam para a primeira rodada com servidor (390 px e 1400 px). Aplicados por revisão de código: alvos ≥ 44 px (células de 56 px), rótulos, foco visível, destaque em texto, estados vazio/erro/carregando/sem rede, filtros recolhíveis no celular.
2. **Virtualização manual** (janela de linhas por `onScroll`, altura fixa), em vez de `FlatList`, porque o nome fica numa coluna parada ao lado da rolagem horizontal; as duas colunas precisam da mesma fatia. Ver `janela` em `regras.ts`.
3. **Prototype removido por inteiro**, inclusive o diário (`src/prototype/Diario.tsx`) e o teste de SQLite. O diário de classe (presença dia a dia, edição de falta e conteúdo) NÃO tem tela real além da Chamada da Fase 5: **pendente de decisão**, recuperar do histórico se for desejado.
4. **Valor máximo da nota** para validar o que se digita: vem da avaliação (`valorMaximo`); sem avaliação usa 10 (decisão do dono), e o servidor valida de verdade.
5. **Correção da gestão em célula vazia**: o app envia `/gestao` mesmo sem nota anterior; se o servidor recusar, o erro aparece no diálogo.
6. **TI**: reabrir período é só Diretor no backend; TI vê o botão de fechar mas não o de reabrir.
7. **Gestão e média direta**: a gestão não edita a média direta (o servidor exige o professor da disciplina); a célula explica isso ao toque.
8. **Exportação no nativo** usa `expo-file-system` + `expo-sharing` (novas); não testada em aparelho. O arquivo vai para o cache do aparelho e não é apagado pelo app.
9. **Destaque branco da marca** (gap da Fase 1) continua pendente de confirmação.

# Gaps e padrões aplicados (Fase 7)

1. **Nada foi executado em aparelho**: fila, SQLCipher, NetInfo e AppState só passaram por typecheck, lint, testes com disco e servidor FALSOS (`src/offline/motor.test.ts`) e bundle web/Android. Telas de Pendentes e indicador NÃO vistas (sem API com banco).
2. **Web não guarda fila** (decisão da Fase 10: nenhum dado de aluno persiste no navegador). No web o lançamento é enviado na hora; se falhar, a tela mantém o que foi digitado e mostra o erro. Offline de verdade é só no app.
3. **Fila nunca é apagada por prazo.** Os 14 dias (`EXPO_PUBLIC_CACHE_OFFLINE_DIAS`) apagam só o cache de leitura e os cursores quando há lançamento não enviado; sem pendência, apaga o banco todo (comportamento da Fase 10). Sessão que expira (refresh recusado) também preserva a fila, cifrada; sair de propósito apaga tudo, depois de pedir confirmação se houver lançamento não enviado.
4. **Fila por usuário**: lançamentos de outro usuário que ficaram no aparelho não aparecem nem sobem; ficam cifrados até o apagamento por logout/vencimento sem pendência.
5. **Confirmado sai da fila** (o servidor já guarda e audita); não há histórico local de confirmados.
6. **Substituição**: novo lançamento no mesmo alvo (mesma nota, mesma chamada, mesmo conteúdo) troca o item ainda não confirmado, mantendo a versão-base original; a tela mostra o valor local, então a troca é consciente. Item "enviado" nunca é trocado.
7. **Conflito de outro aparelho** chega por `/sync/avisos` (últimos 30 dias) e vira aviso "Entendi" (sem reenvio possível: o app não tem o corpo). Conflito do próprio aparelho oferece "Lançar de novo" (vira o mais recente, base = versão do servidor) ou "Manter o do servidor".
8. **Classificação do motivo de rejeição** (período fechado / sem permissão / relógio / dado inválido) é por texto da mensagem do servidor, só para explicar e escolher a ação; o servidor não manda código. Pedir `codigo` em `SyncItemResponse`.
9. **Leitura offline é "o que já foi visto"** (cache por tela: Hoje, Chamada, Notas) mais turmas/alunos/avaliações do delta (alunos usados na chamada). Mapão offline e aulas ainda não vistas: contrato pendente (ver `ENDPOINTS_PENDENTES.md`).
10. **Configuração**: `cacheDias` do servidor não é usado; vale o do ambiente.
11. **Página de configurações**: a sincronização (última vez, "Sincronizar agora") está no menu da conta; não existe tela de configurações separada para o professor.

# Gaps e padrões aplicados (Fase 8)

1. **Sem verificação visual**: não há API com banco; nenhuma tela da fase foi vista em navegador/aparelho (celular estreito e web largo NÃO inspecionados). `critique/polish/adapt/harden` foram aplicados por revisão de código (estados vazio/erro/carregando em toda lista, alvos ≥ 44 px, rótulos de acessibilidade, erros por campo). Nativo NÃO executado.
2. **Ata de resultados finais em destaque na época de fechamento**: sem sinal do servidor (ver ENDPOINTS_PENDENTES.md); aplicado o padrão seguro: atalho secundário sempre visível.
3. **Painel só para a secretaria**: o backend só libera `/painel` para Direção, TI e Secretaria; a Coordenação segue com "Em construção" no início, e a Direção mantém "Resultados" (fora desta fase).
4. **Documentos para a Direção**: o backend libera `/documentos` só para Diretor e Secretaria (TI recebe 403). Item "Documentos" foi adicionado à Direção; para TI a mensagem do servidor aparece na tela.
5. **Dependências novas**: `expo-document-picker` (escolher o CSV no aparelho; no web usa `<input type=file>` em `.web.ts`) e `expo-clipboard` (copiar o Pix). Ambas oficiais do Expo, versões fixadas pelo `expo install`.
6. **Prévia de tema** (Configurações): mostra o par digitado nos dois modos usando `criarTokens`; a escola só vê o tema salvo no próximo acesso (`/public/tema` é lido antes do login).
7. **Camadas**: o app só oferece funções abaixo da camada de quem cria (Direção/TI: Professor, Secretaria, Coordenação). Professor escolhe escopo Turma, Série ou Disciplina; Coordenação, Segmento; Secretaria, Escola. A mesma pessoa pode ter várias funções (decisão do dono).
8. **Desativar** exige motivo (mínimo 3 caracteres) no app; o servidor decide o resto. Não há botão de excluir em lugar nenhum.
9. **Importação**: sempre simula antes de gravar; se houver linhas com erro, a confirmação avisa que só as corretas serão gravadas.
10. **Plano "somente leitura"** é exibido a partir de `somenteLeitura` da assinatura; o bloqueio das ações nas outras telas continua sendo do servidor (403 com mensagem).

# Gaps e padrões aplicados (Fase 9)

1. Nenhum endpoint real disponível: todo o e2e usa a API interceptada pelo navegador (`e2e/api.ts`, só em testes). Passar no e2e prova o cliente, não o contrato com o servidor.
2. `critique`/`audit` visuais com captura de tela não foram feitos (sem passagem visual nesta execução automática); a auditoria foi por código, varreduras e checagens automáticas. Fica para a revisão humana no piloto.
3. Playwright usa o Google Chrome instalado (`channel: "chrome"`); sem ele, rodar `npx playwright install chromium` e remover o canal.
4. `@playwright/test` entrou como devDependency (e2e do prompt). Sem outras dependências novas.
5. Fonte em px fixos no web: não acompanha a escala do navegador (herdado, ver Fase 2).
