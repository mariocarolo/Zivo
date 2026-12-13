// Gera as capturas de conversa fictícias usadas como exemplos de evidência.
// Uso: node scripts/gerar-exemplos.mjs   (requer Playwright instalado no ambiente)
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
// O Playwright vem instalado globalmente no ambiente; não é dependência do projeto.
const require = createRequire(`${execSync("npm root -g").toString().trim()}/`);
const { chromium } = require("playwright");

const pagina = ({ data, texto, hora }) => `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><style>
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

const exemplos = [
  {
    arquivo: "whatsapp-terca.png",
    data: "terça-feira, 25/Ago",
    hora: "19:12",
    texto: "André, preciso da planilha de fornecedores até quinta, às 12h. Sem ela, não conseguimos cadastrar os fornecedores na sexta para você testar o pedido na segunda.",
  },
  {
    arquivo: "whatsapp-depois-do-prazo.png",
    data: "quinta-feira, 27/Ago",
    hora: "16:40",
    texto: "André, sem a planilha a Engenharia não consegue cadastrar os fornecedores amanhã e vamos ter que remarcar o teste de segunda.",
  },
  {
    arquivo: "whatsapp-outro-cliente.png",
    data: "terça-feira, 18/Ago",
    hora: "10:26",
    texto: "Paula, preciso da lista de aprovadores do Cliente P até quinta. Sem ela, não conseguimos configurar o fluxo de aprovação na sexta para vocês testarem na segunda.",
  },
];

const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 603, height: 400 }, deviceScaleFactor: 2 });
for (const e of exemplos) {
  const p = await ctx.newPage();
  await p.setContent(pagina(e));
  await p.screenshot({ path: `public/exemplos/${e.arquivo}`, fullPage: true });
  await p.close();
}
await b.close();

writeFileSync(
  "public/exemplos/email-so-prazo.eml",
  [
    "From: =?UTF-8?Q?Jo=C3=A3o?= <joao@zsoftware.example>",
    "To: =?UTF-8?Q?Andr=C3=A9?= <andre@clientea.example>",
    "Date: Tue, 25 Aug 2026 11:02:00 -0300",
    "Subject: Re: Cadastro de fornecedores para o teste do Cliente A",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "",
    "André, só reforçando: preciso da planilha dos fornecedores autorizados até quinta, 27/Ago, às 12h.",
    "",
    "Obrigado,",
    "João",
    "",
  ].join("\r\n"),
);
console.log("exemplos gerados");
