// Gera a captura fictícia de WhatsApp usada no Evento 2 (Cliente A).
// Uso: node scripts/gerar-exemplos.mjs   (requer Playwright instalado no ambiente)
//
// O texto da mensagem vem de lib/records.ts (WHATSAPP_EXEMPLO.texto), para que a
// imagem e o resto do protótipo nunca digam coisas diferentes.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { execSync } from "node:child_process";
// O Playwright vem instalado globalmente no ambiente; não é dependência do projeto.
const require = createRequire(`${execSync("npm root -g").toString().trim()}/`);
const { chromium } = require("playwright");

const registros = readFileSync(new URL("../lib/records.ts", import.meta.url), "utf8");
const bloco = registros.slice(registros.indexOf("export const WHATSAPP_EXEMPLO"));
const texto = bloco.match(/texto:\s*"([^"]+)"/)?.[1];
const arquivo = bloco.match(/arquivo:\s*"\/exemplos\/([^"]+)"/)?.[1];
if (!texto || !arquivo) throw new Error("WHATSAPP_EXEMPLO não encontrado em lib/records.ts");

const pagina = ({ data, hora }) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:603px;background:#0b141a;font-family:-apple-system,"Helvetica Neue",Helvetica,Arial,sans-serif;color:#e9edef}
.conversa{padding:18px 14px 22px;background:#0b141a;background-image:radial-gradient(#111d24 1px,transparent 1px);background-size:14px 14px}
.data{display:table;margin:0 auto 16px;padding:6px 12px;border-radius:8px;background:#182229;color:#8696a0;font-size:13px}
.bolha{margin-left:auto;max-width:470px;padding:10px 12px 8px 14px;border-radius:14px 14px 4px 14px;background:#144d37;font-size:21px;line-height:1.32}
.rodape{display:flex;justify-content:flex-end;gap:6px;align-items:center;margin-top:2px;font-size:13px;color:#a7c4b5}
.rodape svg{width:18px;height:12px}
.barra{display:flex;align-items:center;gap:12px;padding:12px 14px 34px;background:#1f2c33}
.campo{flex:1;height:38px;border-radius:19px;background:#2a3942}
.botao{width:38px;height:38px;border-radius:50%;background:#21c063}
.mais{font-size:28px;color:#e9edef;line-height:1}
</style><body><div class="conversa"><div class="data">${data}</div><div class="bolha">${texto}<div class="rodape"><span>${hora}</span><svg viewBox="0 0 18 12" fill="none" stroke="#53bdeb" stroke-width="1.6"><path d="M1 6.5l3.2 3.2L11 2.2"/><path d="M7 9.7L13.8 2.2M9.8 9.2l.6.5L17 2.2"/></svg></div></div></div><div class="barra"><span class="mais">+</span><div class="campo"></div><div class="botao"></div></div></body></html>`;

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 603, height: 200 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.setContent(pagina({ data: "terça-feira, 25/Ago", hora: "19:12" }));
const altura = await p.evaluate(() => document.body.scrollHeight);
await p.screenshot({ path: `public/exemplos/${arquivo}`, fullPage: true });
await b.close();
console.log(`gerado public/exemplos/${arquivo}: ${603 * 2} x ${altura * 2}`);
