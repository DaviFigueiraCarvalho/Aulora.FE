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
