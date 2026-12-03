# Product

<!-- impeccable:product-schema 1 -->

> Registro **inferido** dos documentos do projeto (requisitos, guias, decisões do dono) numa execução automática em que ninguém podia responder à entrevista do `init`. Fatos marcados com *(inferido)* devem ser confirmados pelo dono.

## Platform

adaptive

## Users

Quatro papéis, dois contextos de uso:
- **Professor**: em sala de aula, no celular, de pé, com pouco tempo entre aulas. Faz chamada, lança notas, registra conteúdo, consulta o mapão. Pode estar sem internet.
- **Secretaria**: no computador, sentada, em sessões longas. Cadastra alunos, turmas, matrículas, emite documentos.
- **Coordenação** e **Direção/TI**: acompanham turmas, fechamento, usuários e auditoria; usam web e celular. Uma pessoa pode acumular funções na mesma conta.
- Muitos alunos são menores de idade: os dados deles (CPF, endereço, notas) pedem cuidado.

## Product Purpose

Aulora é um sistema de gestão escolar multiescola (dados isolados por escola). Substitui planilha e caderno de chamada: o professor lança presença e notas com poucos toques, a secretaria mantém a estrutura acadêmica e os documentos, a coordenação fecha o período. Sucesso = chamada e notas lançadas mais rápido do que no papel, sem erro de média e sem perda de dado quando a rede cai.

## Positioning

Feito para a rotina real de escola brasileira: o **mapão** (grade aluno × avaliações, com média e frequência) é a peça central, editável no celular e no computador com uma única base de código. A escola define os componentes de avaliação de cada período; o professor só lança.

## Operating Context

- Mapão: grade grande e editável, coluna do aluno fixa, destaque de aluno abaixo da média ou com faltas demais (sempre também em texto, nunca só em cor).
- Chamada: a aula nova nasce com todos presentes; o professor marca só quem faltou.
- Média do período: média simples dos componentes lançados, ou lançada direto (a direta prevalece; apagada, volta ao cálculo).
- Escala de notas 0–10, média mínima 6, frequência mínima 75%, uma casa decimal *(decisões do dono)*.
- Offline para o professor; cache apagado após 14 dias sem sincronizar.
- Identidade por escola: plano Padrão usa o par de cores do ambiente; plano Personalizado recebe o par da API no login.

## Capabilities and Constraints

- Expo + React Native + react-native-web (web, iOS, Android); Expo Router; NativeWind e tokens. Stack ainda **não confirmada** em aparelho real *(ver `docs/decisoes.md`)*.
- Backend é a autoridade (permissões, médias oficiais, fechamento). O frontend mostra, coleta e envia; `src/domain` só prévia/offline.
- Tudo que varia por escola, plano ou ambiente é configuração, não código; módulos ligados por capacidade.
- Recuperação de senha e 2FA existem prontos, mas desligados até haver e-mail.
- Administração da plataforma é outro app (`Aulora.Admin`), fora deste.
- Indefinido: modo único de média (direta × por componente) por escola ou por série; formato do mapão impresso.

## Brand Commitments

- Nome: **Aulora**. Português do Brasil, direto e humano.
- Marca com exatamente **duas cores** configuráveis (principal e destaque). Padrão do ambiente: `#087F83` e `#FFFFFF` *(decisão do dono; destaque branco ainda a confirmar, ver `GAPS.md`)*.
- Sem logo nem tipografia própria definidos *(inferido)*.

## Evidence on Hand

- Backend completo (be01–be09) em `Aulora.API`.
- Protótipo descartável do mapão e do diário em `src/prototype`, com dados fixos. Nenhum teste com professor em aparelho real ainda. Sem depoimentos, métricas nem clientes reais; nada disso deve ser inventado.

## Product Principles

1. **Tarefa antes de expressão**: velocidade e legibilidade vencem enfeite; a marca aparece em detalhes precisos.
2. **Nada depende só de cor**: estado crítico sempre também em texto ou símbolo.
3. **Erro barato**: lançamento fácil de corrigir, validação na hora, nada some sem aviso.
4. **Configurar o que varia, nada além**: a escola, o plano e o ambiente mudam o produto sem código novo.
5. **Funciona sem rede** para quem está em sala.

## Accessibility & Inclusion

WCAG AA (texto ≥ 4,5:1; componentes ≥ 3:1), alvos de toque ≥ 44 px, foco visível, leitor de tela, fonte ajustável, redução de movimento, modo escuro. Usuários com pouca prática digital e telas de celular de entrada.
