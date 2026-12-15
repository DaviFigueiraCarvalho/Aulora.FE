import { chromium } from "@playwright/test";
const base = "http://localhost:8080";
const b = await chromium.launch({ channel: "chrome" });
async function entrar(usuario, senha) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true });
  const p = await ctx.newPage();
  await p.goto(base + "/login");
  await p.waitForTimeout(1500);
  const cod = p.getByLabel(/código da escola/i);
  if (await cod.count()) { await cod.fill("colegio-evolucao"); await p.getByRole("button", { name: /continuar|avançar/i }).first().click(); await p.waitForTimeout(800); }
  await p.getByLabel(/usuário/i).fill(usuario);
  await p.getByLabel(/senha/i).fill(senha);
  await p.getByRole("button", { name: /^entrar$/i }).click();
  await p.waitForTimeout(2500);
  return p;
}
async function medir(p, r) {
  await p.goto(base + r); await p.waitForTimeout(2500);
  const x = await p.evaluate(() => {
    let melhor = null;
    for (const e of document.querySelectorAll("*")) {
      const falta = e.scrollHeight - e.clientHeight;
      if (falta > 2 && e.clientHeight > 100) {
        const antes = e.scrollTop; e.scrollTop = 99999; const moveu = e.scrollTop !== antes; e.scrollTop = antes;
        if (!melhor || falta > melhor.falta) melhor = { falta, moveu, tag: e.tagName };
      }
    }
    const maxBottom = Math.max(...[...document.querySelectorAll("body *")].map((e) => e.getBoundingClientRect().bottom));
    return { melhor, conteudoAte: Math.round(maxBottom), altura: innerHeight, texto: document.body.innerText.slice(0, 40).replace(/\n/g, " ") };
  });
  console.log(r, JSON.stringify(x));
}
let p = await entrar("valdir.figueira", "Valdir@2026");
for (const r of ["/direcao", "/direcao/turmas", "/direcao/mapao", "/direcao/documentos", "/direcao/usuarios", "/direcao/configuracoes", "/direcao/importacao", "/direcao/minha-assinatura", "/direcao/auditoria", "/seguranca"]) await medir(p, r);
p = await entrar("gabriela.santana", "Gabriela@2026");
for (const r of ["/secretaria", "/secretaria/alunos", "/secretaria/matriculas", "/secretaria/turmas", "/secretaria/calendario", "/secretaria/documentos", "/secretaria/pagamentos", "/secretaria/importacao"]) await medir(p, r);
await b.close();
