# Segurança do build web

- **CSP e cabeçalhos**: `public/_headers` (copiado para `dist/` no export; vale em Cloudflare Pages/Netlify) e `hospedagem/nginx.conf.exemplo`. Troque `SEUDOMINIO` e a origem da API (`connect-src`).
- **`style-src 'unsafe-inline'`** é necessário porque o react-native-web injeta `<style>` em tempo de execução. Scripts NÃO usam `unsafe-inline` nem `unsafe-eval` (o export do Expo serve JS em arquivos). Se um provedor de analytics ou fonte externa for adicionado, a política precisa ser revista de propósito.
- **Cookie do refresh**: `HttpOnly`, `Secure`, `SameSite` no servidor; o JS nunca o lê. App e API no mesmo domínio base (`api.{dominio}`).
- **Proibido** `dangerouslySetInnerHTML`/`innerHTML` (regra ESLint `no-restricted-syntax` e teste). Link externo: `target="_blank"` só com `rel="noopener noreferrer"` (teste varre o código; hoje não há link externo).
- **Nada pessoal em URL, log ou mensagem de erro**: `no-console` no ESLint, teste de mensagens, token do link de recuperação sai da URL ao abrir (`setParams`).
- **Verificação real**: os cabeçalhos só valem quando servidos; conferir com `curl -I` no ambiente de homologação e com o scan ZAP baseline.
