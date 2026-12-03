---
name: Aulora
description: Caderno de chamada digital para escola: sóbrio, legível, bicolor configurável.
colors:
  principal: "#087F83"
  principal-texto-claro: "#087376"
  principal-texto-escuro: "#4CA2A5"
  destaque: "#FFFFFF"
  fundo-claro: "#F5FAFA"
  superficie-claro: "#FFFFFF"
  texto-claro: "#011314"
  fundo-escuro: "#010F10"
  superficie-escuro: "#011718"
  texto-escuro: "#EEF6F6"
  erro-claro: "#B3261E"
  erro-escuro: "#F2B8B5"
  sucesso-claro: "#1B6E3C"
  sucesso-escuro: "#8FD3A3"
  aviso-claro: "#8A5A00"
  aviso-escuro: "#F0C36B"
typography:
  corpo:
    fontFamily: "system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "22px"
  titulo:
    fontFamily: "system-ui, sans-serif"
    fontSize: "24px"
    fontWeight: 700
    lineHeight: "30px"
    letterSpacing: "-0.3px"
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.principal}"
    rounded: "{rounded.md}"
    height: "44px"
  button-secondary:
    backgroundColor: "{colors.superficie-claro}"
    textColor: "{colors.principal-texto-claro}"
    rounded: "{rounded.md}"
    height: "44px"
  campo:
    backgroundColor: "{colors.superficie-claro}"
    rounded: "{rounded.md}"
    height: "44px"
---

# Design System: Aulora

Os hexadecimais acima são só o par padrão do ambiente (`#087F83` + `#FFFFFF`), em claro e escuro. **A fonte da verdade é `src/theme/tokens.ts`**: ali tudo é derivado das duas cores de marca. Nenhum hex vive fora de `src/theme`.

## Overview

**Caderno de chamada, não painel de SaaS.** Interface de trabalho (modo Operate) usada em pé, no celular, entre uma aula e outra, e sentada, no computador da secretaria. Densidade calma, hierarquia por peso e espaço, borda fina em vez de sombra, cantos pouco arredondados. A marca aparece em detalhes precisos (barra de topo, ação primária, foco), nunca como decoração.

Proibido aqui: gradiente em texto, vidro decorativo, grade de cards idênticos, emoji ou glifo no lugar de ícone, borda lateral colorida em card, kicker acima de título, número gigante sem função, sombra genérica.

## Colors

Exatamente **duas cores de marca**, configuráveis (`EXPO_PUBLIC_COLOR_MAIN`, `EXPO_PUBLIC_COLOR_ACCENT`; a escola no plano Personalizado as substitui pelo par vindo da API no login, sem recarregar).

- **Principal**: carrega superfícies de navegação (barra de topo), ação primária, foco e seleção. Se não alcança contraste contra a superfície, é ajustada de tom e o desenvolvimento avisa no log.
- **Destaque**: escasso (cerca de 10% da área): ação principal da tela, item ativo, ênfase de dado crítico. Quando é claro demais para traço (ex.: branco), `destaqueTraco` usa a principal escurecida.
- **Derivados por código**: fundo, superfície, superfície alternativa e borda são neutros tingidos pela principal; escala de 10 tons (`escala`); `principalSuave` (fundo tingido); estados hover/pressed; texto sobre cada cor escolhido por contraste.
- **`principalTexto`**: a principal quando usada como TEXTO (links, botão secundário). Exigência de 4,5:1 contra superfície, superfície alternativa, fundo e fundo tingido; o traço/borda aceita 3:1.
- **Semânticas fixas** (erro, sucesso, aviso e versões suaves): independentes da marca.
- **Escuro**: derivado da mesma marca; no escuro, hover e pressed clareiam o fundo do botão primário, então o texto é recalculado por estado.
- Estado nunca depende só de cor: sempre há texto ou símbolo junto (ex.: "abaixo do mínimo", marcador ▼ no dado).

## Typography

Fonte do sistema (sem download, nativa em cada plataforma). Escala por variante em `tipografia`: legenda 12, rótulo 13, corpo 15, corpo forte 15/600, subtítulo 18, título 24, display 32; razão ~1,2, altura de linha 1,4 a 1,5, tracking levemente negativo só nos títulos. Números sempre `tabular-nums` (notas e frequência alinham em coluna). O tamanho acompanha a fonte do sistema no nativo.

## Layout

Espaçamento em degraus 4/8/12/16/24/32/48. Conteúdo de leitura e formulário limitado a 720 px; telas de grade ocupam a largura toda. Breakpoints: 600 (médio) e 960 (largo). Alvo de toque mínimo de 44 px em tudo que é tocável. Safe area respeitada em `Tela`. A grade (`ui/grade`) mede o próprio contêiner, mantém a coluna do aluno fixa e o cabeçalho sincronizado com a rolagem horizontal.

## Elevation & Depth

Em repouso, profundidade vem de **tom e borda de 1 px**, não de sombra. Sombra só no que flutua: menu (`elevacao.flutuante`) e diálogo (`elevacao.modal`), sempre com deslocamento e desfoque, tingida pela marca. Véu atrás de modais (`veu`).

## Shapes

Cantos 6 (campos pequenos, caixa de seleção), 10 (botões, campos, superfícies), 14 (diálogos). Pílula só para chip/status. Nada de círculos decorativos.

## Components

Todos em `src/ui`, em React Native (web, iOS, Android), com tokens: `Tela`, `Superficie`, `Texto`, `Botao` (primário, secundário, destrutivo, fantasma; hover, pressed, foco, desabilitado, carregando), `Campo` (rótulo, ajuda, erro em texto e anunciado), `Select` (SmartSelect, pesquisável, paginado), `Caixa`, `Chave`, `ToastProvider`/`useToast`, `Dialogo`, `ConfirmDialog` (o botão diz a ação), `EstadoVazio`, `EstadoErro` (com "Tentar de novo"), `Carregando` (esqueleto; parado com "reduzir movimento"), `BannerOffline`, e a base da grade: `Grade`, `CelulaEditavel`, `ColunaFixa`.

- **Foco**: contorno de 2 px na cor `foco`, deslocado 2 px, igual em todo o app.
- **Célula editável**: um toque abre o campo; só a célula ativa monta um `TextInput`; Enter confirma e desce.
- **Cores por variante** vivem em `ui/cores.ts` (puro) e são validadas em `ui/componentes.test.ts` em 4 pares de marca × claro/escuro.
- **Galeria** (`/galeria`, só em desenvolvimento) mostra tudo em claro/escuro e com dois pares de marca.

## Do's and Don'ts

- Faça: derive cor de `Tokens`; use `Texto` e a escala; escreva microcopy em português direto ("Fechar bimestre", não "OK"); nomeie a recuperação em todo erro.
- Faça: ao criar componente com cor nova, acrescente o par em `ui/paresDeCor.ts`.
- Não: hex fora de `src/theme`; `Platform.OS` espalhado (use `.web.ts`/`.native.ts`); dado fixo em tela real; sombra em superfície em repouso; destaque disputando função com a principal.
- Não: depender só de cor para estado; alvo de toque menor que 44 px; animação que atrase a tarefa.
