# Checklist de segurança do frontend (ASVS nível 1 + OWASP Mobile Top 10)

Status: **OK** = feito e com evidência verificável aqui · **Parcial** = feito em código, falta ambiente/aparelho · **N/V** = não verificado · **Backend** = responsabilidade do servidor.

| Item | Status | Evidência |
|---|---|---|
| ASVS V2 — senha: mínimo 10, sem regra de composição, confirmação | OK (UX) | `src/seguranca/regras.ts` `erroDeSenha` + teste; o servidor valida (Backend) |
| V2 — login com mensagem genérica, limpa a senha após falha | OK | `app/login.tsx`; 401/429 em `mensagemDeErro` |
| V2 — 2FA (TOTP) ativar/desativar com reautenticação, códigos de recuperação uma vez | OK (só contrato simulado) | `app/seguranca.tsx`; desligado por `/features`; NÃO exercitado contra servidor real |
| V2 — recuperação de senha sem enumeração (resposta sempre igual) | OK | `app/recuperar-senha.tsx` |
| V2 — reset administrativo: motivo obrigatório, senha não reaparece, auditoria visível | OK (UI) | `src/shell/Usuarios.tsx`; auditoria depende do filtro assumido (ver ENDPOINTS_PENDENTES) |
| V2 — senha provisória obrigatória trocar no 1º acesso | OK | `AreaAutenticada` → `TrocarSenhaObrigatoria` (`trocarSenha` de `/auth/me`) |
| V3 — access token só em memória; refresh em cookie HttpOnly (web) / SecureStore (app) | OK | `src/auth/gestor.ts`, `plataforma(.web).ts`; testes "sessão" |
| V3 — logout apaga sessão e cache; sessão encerrada pelo servidor também | OK | teste `logout apaga o refresh e o cache offline` |
| V4 — permissão só mostra/oculta; servidor decide | OK | `src/auth/permissoes.ts` |
| V4 — recurso desligado invisível e inacessível por URL | OK | `Stack.Protected` em `app/_layout.tsx` + teste de guarda; comportamento do roteador em navegador NÃO exercitado |
| V5 — sem HTML cru; nomes/campos só como texto | OK | regra ESLint + teste varrendo `src`; RN renderiza só `<Text>` |
| V7 — nada pessoal em log, URL, erro | OK | `no-console` (ESLint), teste de mensagens, token do link sai da URL |
| V8/Mobile M9 — cache offline cifrado em repouso | **Parcial** | Caminho: **criptografia do banco (SQLCipher)** via `expo-sqlite` `useSQLCipher` + chave aleatória de 256 bits no SecureStore (`src/seguranca/cofre.ts`). Nada de aluno é gravado ainda (cache offline é a Fase 7); nenhum banco foi aberto cifrado em aparelho |
| V8 — apagar no logout e após N dias sem sincronizar (padrão 14, configurável) | OK (lógica) | `cofre.ts`, `cacheVencido` testado; `EXPO_PUBLIC_CACHE_OFFLINE_DIAS` |
| V8 — web não persiste dado de aluno | OK | `cofre.web.ts`; só o código da escola vai ao `localStorage` (teste) |
| Mobile M — bloqueio por biometria opcional | Parcial | `src/shell/Bloqueio.tsx` (fase 3); sem aparelho |
| Mobile — ocultar conteúdo na troca de apps | Parcial | `Privacidade.tsx` (véu quando o app sai de foco) |
| Mobile — impedir captura em telas sensíveis | Parcial | `useTelaSensivel` (`expo-screen-capture`) em Segurança da conta e Usuários. Limites: iOS não impede print, só gravação/espelho; ficha médica/CPF entram quando essas telas existirem |
| V12 — upload de logo: só PNG/JPEG/WebP, ≤512 KB, sem SVG (UX) | Parcial | `erroDeLogo` testado; **não há tela nem endpoint de upload** (ver pendentes) |
| V12/V13 — exportação nunca montada no cliente | OK | teste varre `src` (sem CSV/Blob); usar `/exportacoes/*` do backend |
| V14 — CSP e cabeçalhos | Parcial | `public/_headers` (copiado ao `dist`), `hospedagem/nginx.conf.exemplo`, `docs/seguranca-web.md`; NÃO conferidos em servidor real |
| V14 — links externos com noopener | OK | teste (hoje não há link externo) |
| V14 — dependências: `npm audit` no CI (alta falha), Dependabot | Parcial | `.github/workflows/frontend-seguranca.yml`, `.github/dependabot.yml`; `npm audit` local: 0 alta, 3 moderadas (cadeia do `expo`/`@expo/fingerprint`) |
| M8 — injeção/depuração: sem segredo no código | OK | busca: nenhum segredo; só `EXPO_PUBLIC_*` (públicos por natureza) |

## NÃO verificado (decisão futura ou depende de ambiente)
- Aparelho real iOS/Android: SQLCipher, SecureStore, biometria, FLAG_SECURE, véu de privacidade, leitor de QR com o QR da tela.
- Jailbreak/root (detecção) e pinagem de certificado: **não implementados**; decisão futura.
- Cabeçalhos/CSP servidos em hospedagem real e scan OWASP ZAP baseline.
- Telas de login, recuperação, segurança e usuários **não foram vistas no navegador** (sem API com banco): só typecheck, lint, testes e export.
- `npm audit`: moderadas na cadeia do Expo sem correção sem quebra de versão; acompanhar o SDK.
