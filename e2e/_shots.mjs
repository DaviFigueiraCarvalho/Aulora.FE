import { chromium } from "@playwright/test";
const base = "http://localhost:8080";
const out = "C:/Users/FEDERA~1/AppData/Local/Temp/claude/s/433945147039/scratchpad/";
const b = await chromium.launch({ channel: "chrome" });
const ctx = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true });
const p = await ctx.newPage();
await p.goto(base + "/login"); await p.waitForTimeout(2000);
const cod = p.getByLabel(/código da escola/i);
if (await cod.count()) { await cod.fill("colegio-evolucao"); await p.getByRole("button", { name: /continuar|avançar/i }).first().click(); await p.waitForTimeout(800); }
await p.getByLabel(/usuário/i).fill("wallace"); await p.getByLabel(/senha/i).fill("Wallace@2026");
await p.getByRole("button", { name: /^entrar$/i }).click(); await p.waitForTimeout(3000);
await p.goto(base + "/professor/mapao"); await p.waitForTimeout(3500);
await p.screenshot({ path: out + "mapao2.png" });
await p.getByRole("button", { name: "Sair da conta" }).click(); await p.waitForTimeout(2500);
console.log(await p.evaluate(() => document.body.innerText.slice(0, 80).replace(/\n/g, " | ")));
await b.close();
