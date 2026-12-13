// Os 13 testes da revisão V3, executados em um navegador de verdade (Chromium).
//
// Precisa de três processos locais (ver modelo-substituto.mjs):
//   APP_REAL  (padrão http://localhost:3100): o app como é publicado, com a IA inativa.
//   APP       (padrão http://localhost:3101): o app com IA_MODO=ativa apontando para o modelo substituto de teste.
//   MODELO    (padrão http://127.0.0.1:3199): o modelo substituto.
//
// O que este roteiro prova e o que não prova: ele exercita a interface, as rotas do servidor,
// as regras em código e a validação do texto do modelo. As respostas "do modelo" vêm do
// substituto, inclusive respostas erradas de propósito. Ele NÃO mede a qualidade do modelo
// real: nenhuma chamada a um modelo de verdade é feita aqui.
//
// Uso: node tests/navegador/cenarios.mjs [número do teste ...]
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";

// O Playwright vem do ambiente (instalação global), não das dependências do projeto.
const { chromium } = createRequire(join(execSync("npm root -g").toString().trim(), "/"))("playwright");

const APP = process.env.APP || "http://localhost:3101";
const APP_REAL = process.env.APP_REAL || "http://localhost:3100";
const MODELO = process.env.MODELO || "http://127.0.0.1:3199";
const SAIDA = process.env.SAIDA || "/tmp/qa-v3";
mkdirSync(SAIDA, { recursive: true });

const SEXTA = "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/Set, às 16h? Obrigado, João.";
const URGENTE = "Bruno, preciso da planilha de fornecedores com urgência. Não dá para atrasar de novo.";
const PROPRIO =
  "Bruno, preciso da planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta, 18/Set, para importar os dados, e o teste com vocês é na segunda, 21/Set. Se chegar depois, teremos que remarcar o teste. Abraço, João";
const SEM_PRAZO = "Bruno, preciso da planilha de fornecedores. A Engenharia vai importar os dados na sexta, 18/Set, e o teste com vocês é na segunda, 21/Set. Abraço, João";

const TITULO = "Como acompanhar o desempenho de ~1.000 pessoas de forma contínua e eficiente?";
const FOCO_1 =
  "A planilha de fornecedores do Cliente A precisa chegar até quinta, 27/Ago, às 12h. A Engenharia reservou a sexta, 28/Ago, para importar os fornecedores, e o teste com Compras do Cliente A está marcado para segunda, 31/Ago.";
const OBS_2 = "O teste do Cliente A aconteceu dois dias úteis depois do previsto. Você havia comunicado as consequências do atraso antes do prazo, por um canal fora do e-mail do projeto.";
const DICA_FORMALIZAR = "Se combinar um prazo ou uma entrega por telefone ou por outro canal, formalize o que foi acordado por e-mail.";
const DICA_CONVERSA = "Se o alinhamento for feito por telefone ou por outro canal, formalize o que foi combinado por e-mail.";
const PRIMEIRO_EMAIL = "1º e-mail (segunda-feira, 24/Ago, 09h10): e-mail com o prazo para envio dos dados do cliente (27/Ago, às 12h) mencionado de forma clara.";
const RESUMO_MARIA =
  "Teste do Cliente A realizado dois dias úteis depois do previsto. Há evidência de que João avisou o cliente antes do prazo, porém fora do e-mail. João recebeu a orientação de formalizar as comunicações relevantes com clientes por e-mail.";
const QUINZENA =
  "A quinzena ainda está aberta. O agente está conferindo com o João os registros de um evento desta semana e só traz o resumo a você quando ela fecha. O que ele anexar muda o que você vai ler.";
const MSG_CLIENTE_B =
  "João, no Cliente B, o prazo para recebimento da planilha de fornecedores vence na quinta, 17/Set, às 12h. A Engenharia reservou a sexta, 18/Set, para importar os dados, e o teste está marcado para segunda, 21/Set.";
const RECONHECIMENTO = "Você comunicou ao Bruno o prazo e o que dependia do recebimento da planilha. O teste do Cliente B aconteceu na data combinada.";
const DICA_ENGENHARIA = "Antes de confirmar o próximo cronograma, consulte a Engenharia sobre outras implantações previstas para o mesmo período.";
const DICA_DEPENDENCIAS = "Na próxima solicitação, explique também quais atividades dependem do recebimento dos dados e o que pode acontecer se o prazo não for cumprido.";
const DICA_ADOCAO = "Que tal incluir no cronograma uma confirmação de que o cliente comunicou oficialmente o início da utilização do sistema aos colaboradores?";
const TITULO_5 = "19 de 50 usuários fizeram um pedido. João já havia tomado uma iniciativa.";
const TITULO_6 = "Quanta autonomia João deve ter na próxima implantação?";
const JOAO_6 = "Demonstrou evolução na comunicação com o cliente e iniciativa durante a implantação do Cliente B.";
const REC_PONTUAL = "Ampliar a autonomia do João na próxima implantação, com acompanhamento pontual da Maria.";
const LIDERANCA_APLICACAO = "colaboradores aplicaram o feedback na oportunidade comparável seguinte. Dois ainda apresentam a dificuldade e dois não têm evidências suficientes para uma conclusão.";
const PADRAO = "Em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia.";

/** O que não pode mais aparecer em nenhuma tela. */
const PROIBIDOS = [
  ["Aurora", /aurora/i],
  ["Bossa", /bossa/i],
  ["ABC Software", /\bABC\b/],
  ["marcos", /(?<![\p{L}])marcos?(?![\p{L}])/iu],
  ["Aceite na primeira validação", /aceite na primeira|primeira validação/i],
  ["Cadastro no sistema de RH", /cadastro no sistema de RH/i],
  ["apoio do agente", /(com|sem) apoio|sem consultar o agente|antes de consultar o agente/i],
  ["centro de custo", /centro de custo/i],
  ["Ana", /(?<![\p{L}])Ana(?![\p{L}])/u],
  ["data numérica (27/08)", /\b\d{1,2}\/\d{2}\b/],
  ["data por extenso", /\d{1,2} de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/i],
  ["hora com dois-pontos", /\b\d{1,2}:\d{2}\b/],
  ["Este bloco é texto fixo", /texto fixo/i],
  ["Leitura gravada, não gerada agora", /não gerada agora/i],
  ["Li a captura", /Li a captura/i],
  ["A interpretação está incorreta", /interpretação está incorreta/i],
  ["leitura anterior", /leitura anterior/i],
  ["travessão", /—/],
];
const SO_GESTAO = ["Júnior", "Sênior", "senioridade", "Referências internas", "Recomendação", "Minha equipe", "referência de pleno"];

const resultados = [];
let atual = "";
function ok(cond, nome, extra = "") {
  resultados.push({ cenario: atual, nome, ok: !!cond, extra });
  console.log(`  ${cond ? "OK   " : "FALHA"} ${nome}${!cond && extra ? " :: " + String(extra).slice(0, 400) : ""}`);
}
const semProibidos = (texto, onde) => {
  for (const [nome, re] of PROIBIDOS) {
    const m = texto.match(re);
    ok(!m, `${onde}: sem “${nome}”`, m ? texto.slice(Math.max(0, m.index - 60), m.index + 60) : "");
  }
};

let modoAtual = { defeito: false, falha: 0, atraso: 0 };
const dizer = (m) => fetch(`${MODELO}/_modo`, { method: "POST", body: JSON.stringify(m) });
const modo = (m) => dizer((modoAtual = { defeito: false, falha: 0, atraso: 0, ...m }));
/** Diz ao modelo substituto qual imagem ele vai receber (o navegador recomprime o arquivo). */
const imagem = (qual) => dizer({ ...modoAtual, imagem: qual });
const pedidosAoModelo = async () => (await fetch(`${MODELO}/_pedidos`)).json();

let ipSeq = 10;
async function abrir(browser, base, { largura = 1440, altura = 900, movel = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: largura, height: altura },
    deviceScaleFactor: 1,
    isMobile: movel,
    hasTouch: movel,
    extraHTTPHeaders: { "x-forwarded-for": `10.9.${ipSeq++}.7` },
  });
  const p = await ctx.newPage();
  const erros = [];
  const api = [];
  p.on("console", (m) => m.type() === "error" && erros.push(m.text()));
  p.on("pageerror", (e) => erros.push("pageerror: " + e.message));
  p.on("request", (r) => /\/api\//.test(r.url()) && api.push(`${r.method()} ${new URL(r.url()).pathname}`));
  await p.goto(base, { waitUntil: "networkidle" });
  return { p, ctx, erros, api };
}

const corpo = (p) => p.locator("body").innerText();
const conteudo = (p) => p.locator("#conteudo").innerText();
const limpo = (t) => t.replace(/\s+/g, " ").trim();
const foto = (p, nome, inteira = true) => p.screenshot({ path: `${SAIDA}/${nome}.png`, fullPage: inteira });
const transbordo = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const entrar = async (p) => {
  await p.getByRole("button", { name: /Conhecer a Demo/ }).click();
  await p.waitForSelector(".roteiro");
};
const proximo = async (p) => {
  await p.getByRole("button", { name: /Próximo evento/ }).click();
  await p.waitForTimeout(120);
};
const anterior = async (p) => {
  await p.getByRole("button", { name: /Evento anterior/ }).click();
  await p.waitForTimeout(120);
};
const persona = async (p, nome) => {
  await p.locator(".perspectiva-opcao", { hasText: nome }).click();
  await p.waitForTimeout(80);
};
const aba = async (p, nome) => {
  await p.locator(".aba", { hasText: nome }).click();
  await p.waitForTimeout(80);
};
const evento = async (p) => Number(((await p.locator(".roteiro").innerText()).match(/Evento (\d) de 7/) ?? [])[1]);
const respostas = (p) => p.locator(".resposta-evidencia").count();
async function aguardarResposta(p, antes) {
  await p.waitForFunction((n) => document.querySelectorAll(".resposta-evidencia").length > n || !!document.querySelector(".falha"), antes, { timeout: 30000 });
}
async function usarExemplo(p) {
  await imagem("terca");
  const n = await respostas(p);
  await p.getByRole("button", { name: "Usar exemplo" }).click();
  await aguardarResposta(p, n);
}
async function usarOutro(p, rotulo) {
  await imagem(/outro cliente/.test(rotulo) ? "outro" : "depois");
  const n = await respostas(p);
  const d = p.locator("details.outros-casos");
  if (!(await d.evaluate((e) => e.open))) await d.locator("summary").click();
  await d.locator("li", { hasText: rotulo }).getByRole("button", { name: "Usar" }).click();
  await aguardarResposta(p, n);
}
async function anexarTexto(p, nome, texto) {
  const n = await respostas(p);
  await p.setInputFiles('input[type="file"]', { name: nome, mimeType: "text/plain", buffer: Buffer.from(texto, "utf8") });
  await aguardarResposta(p, n);
}
const ultimaResposta = async (p) => limpo(await p.locator(".resposta-evidencia").last().innerText());
const abrirEditor = (p) => p.getByRole("button", { name: /Abrir o e-mail sugerido|Continuar o e-mail/ }).click();
async function salvar(p) {
  await p.getByRole("button", { name: "Salvar rascunho" }).click();
  await p.waitForFunction(() => /Sugestão de revisão|Pronto para enviar/.test(document.querySelector(".revisao")?.textContent ?? "") || !!document.querySelector(".editor .falha"), null, { timeout: 30000 });
}
/** Simula o envio e espera a demonstração chegar ao evento 5. */
async function enviar(p) {
  await p.getByRole("button", { name: "Simular envio" }).click();
  await p.waitForFunction(() => /Evento 5 de 7/.test(document.querySelector(".roteiro")?.textContent ?? ""), null, { timeout: 30000 });
}
/** Do início até a conversa do Cliente B, com um registro anexado no Cliente A. */
async function ateOClienteB(p, { vivo = true } = {}) {
  await entrar(p);
  await proximo(p);
  if (vivo) await usarExemplo(p);
  else {
    await p.getByRole("button", { name: "Usar exemplo" }).click();
    await p.waitForSelector(".resposta-evidencia");
  }
  await proximo(p);
  await proximo(p);
}
async function escreverEEnviar(p, texto, escolha) {
  await abrirEditor(p);
  if (texto !== null) {
    await p.locator("#email-corpo").fill(texto);
    await salvar(p);
    if (escolha) await p.getByRole("button", { name: escolha, exact: true }).click();
  }
  await enviar(p);
}
/** Abre cada fonte visível, lê a gaveta e fecha. Devolve o texto de todas. */
async function lerFontes(p) {
  const rotulos = [...new Set(await p.locator("#conteudo .fonte").allInnerTexts())];
  let texto = "";
  for (const r of rotulos) {
    await p.locator("#conteudo .fonte", { hasText: r }).first().click();
    await p.waitForSelector("dialog[open]");
    const t = await p.locator("dialog[open]").innerText();
    ok(limpo(t).length > 80, `a fonte “${limpo(r)}” abre com conteúdo`);
    texto += "\n" + t;
    await p.keyboard.press("Escape");
    await p.waitForSelector("dialog[open]", { state: "detached" });
  }
  return texto;
}
/** Texto do evento atual em todas as telas: João e Maria (e a liderança no fim), Painel e Slack, com detalhes abertos e fontes lidas. */
async function varrerEvento(p, { comFontes = true } = {}) {
  let texto = limpo(await p.locator(".roteiro").innerText());
  const n = await evento(p);
  const personas = n === 7 ? ["João", "Maria", "Liderança"] : ["João", "Maria"];
  for (const quem of personas) {
    await persona(p, quem);
    for (const tela of quem === "Liderança" ? ["Painel"] : ["Painel", "Slack"]) {
      await aba(p, tela);
      const abrirRel = p.getByRole("button", { name: /^(Ver detalhes|Avaliar agora)$/ });
      if (await abrirRel.count()) await abrirRel.first().click();
      await p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
      texto += "\n" + (await conteudo(p));
      if (comFontes) texto += await lerFontes(p);
    }
  }
  await persona(p, "João");
  await aba(p, "Painel");
  return texto;
}
const indicador = async (p, nome) => limpo(await p.locator(".indicador", { hasText: nome }).innerText());
const projeto = async (p, nome) => limpo(await p.locator(".cartao-projeto", { hasText: nome }).innerText());

/* ------------------------------------------------------------------ */

const testes = {
  /* 1. Consistência global */
  async 1(browser) {
    const { p, erros } = await abrir(browser, APP_REAL);
    const intro = await corpo(p);
    ok((await p.locator("h1").innerText()).replace(/\s+/g, " ") === TITULO, "abertura: título exato", await p.locator("h1").innerText());
    for (const s of ["CONTEXTO", "CENÁRIO ATUAL", "DEMO"]) ok(intro.toUpperCase().includes(s), `abertura: seção ${s}`);
    for (const s of ["Gestores", "Colaboradores", "A liderança"]) ok((await p.locator(".intro-efeitos strong", { hasText: s }).count()) === 1, `abertura: destaque em “${s}”`);
    ok(limpo(intro).includes("Vamos acompanhar algumas semanas de trabalho de João para entender como essa experiência poderia ser diferente com a Zivo."), "abertura: texto da demo");
    ok(/Analista Pleno de Implantação da Z Software/.test(intro) && /Gerente de Implantação da Z Software/.test(intro), "abertura: João e Maria com os cargos pedidos");
    ok(/Lidera uma equipe de 10 pessoas, incluindo o João/.test(limpo(intro)), "abertura: a Maria lidera 10 pessoas, com o João");
    ok(/10 a 15\s+liderados/.test(limpo(intro)), "abertura: a faixa geral de 10 a 15 liderados continua");
    ok((await p.getByRole("button", { name: /Conhecer a Demo/ }).count()) === 1, "abertura: botão “Conhecer a Demo”");
    // Logo oficial: o arquivo anexado, sem redimensionar por dentro nem distorcer.
    const logo = await p.locator(".logo-zivo img").evaluate((i) => ({ src: i.getAttribute("src"), nw: i.naturalWidth, nh: i.naturalHeight, w: i.getBoundingClientRect().width, h: i.getBoundingClientRect().height, alt: i.alt }));
    ok(logo.src === "/zivo-logo.png" && logo.nw === 600 && logo.nh === 600, "logo: arquivo oficial de 600 x 600 carregado", JSON.stringify(logo));
    ok(Math.abs(logo.w - logo.h) < 0.5 && logo.alt === "Zivo", "logo: proporção original preservada, com texto alternativo");
    semProibidos(intro, "abertura");
    await foto(p, "t01-abertura", false);

    await entrar(p);
    let tudo = "";
    for (let n = 1; n <= 7; n++) {
      if (n === 2) {
        await aba(p, "Slack");
        await p.getByRole("button", { name: "Usar exemplo" }).click();
        await p.waitForSelector(".resposta-evidencia");
      }
      if (n === 4) {
        await aba(p, "Slack");
        await abrirEditor(p);
        tudo += "\n" + (await conteudo(p));
        await enviar(p);
        await anterior(p);
      }
      if (n === 6) {
        await persona(p, "Maria");
        await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
      }
      ok((await evento(p)) === n, `evento ${n} na ordem`);
      const t = await varrerEvento(p);
      semProibidos(t, `evento ${n}`);
      tudo += "\n" + t;
      if (n < 7) await proximo(p);
    }
    await p.getByRole("button", { name: "Sobre a demonstração" }).click();
    const sobre = await p.locator("dialog[open]").innerText();
    semProibidos(sobre, "Sobre a demonstração");
    ok(/A Z Software é a empresa\s+fictícia que usa a solução; a Zivo é quem fornece a solução/.test(limpo(sobre)), "Sobre: distingue a Z Software (cliente fictício) da Zivo (solução)");
    for (const s of ["Z Software", "Cliente A", "Cliente B", "André", "Bruno", "Engenharia", "etapas", "no Cliente A", "do Cliente B"]) ok(tudo.includes(s), `as telas usam “${s}”`);
    ok(!/\bna Cliente [AB]\b|\bda Cliente [AB]\b|\ba Cliente [AB]\b/.test(tudo), "gênero gramatical: o Cliente A, no Cliente B");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    writeFileSync(`${SAIDA}/t01-texto-das-telas.txt`, tudo);
    await p.context().close();
  },

  /* 2. Remoção do indicador e grade do painel */
  async 2(browser) {
    const { p, erros } = await abrir(browser, APP_REAL);
    await entrar(p);
    for (let n = 1; n <= 7; n++) {
      if (n === 2) {
        await aba(p, "Slack");
        await p.getByRole("button", { name: "Usar exemplo" }).click();
        await p.waitForSelector(".resposta-evidencia");
        await aba(p, "Painel");
      }
      if (n === 4) {
        await aba(p, "Slack");
        await abrirEditor(p);
        await enviar(p);
        await anterior(p);
        await aba(p, "Painel");
      }
      await persona(p, "João");
      await aba(p, "Painel");
      const nomes = await p.locator(".indicador > h3").allInnerTexts();
      ok(nomes.join("|") === "Gestão de Prazos|Adoção do Cliente", `evento ${n}: exatamente dois indicadores`, nomes.join("|"));
      const g = await p.evaluate(() => {
        const caixa = (e) => {
          const r = e.getBoundingClientRect();
          return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) };
        };
        return { l1: [...document.querySelectorAll(".grade-3 > .cartao")].map(caixa), l2: [...document.querySelectorAll(".grade-2 > .cartao")].map(caixa), titulos: [...document.querySelectorAll(".grade-3 > .cartao > h3")].map((h) => h.textContent) };
      });
      ok(g.titulos.join("|") === "Cliente A|Cliente B|Seu próximo foco", `evento ${n}: linha 1 é Cliente A, Cliente B e Seu próximo foco`, g.titulos.join("|"));
      const iguais = (l, k) => Math.max(...l.map((c) => c[k])) - Math.min(...l.map((c) => c[k])) <= 1;
      ok(g.l1.length === 3 && iguais(g.l1, "w") && iguais(g.l1, "y") && iguais(g.l1, "h"), `evento ${n}: três colunas iguais e alinhadas`, JSON.stringify(g.l1));
      ok(g.l2.length === 2 && iguais(g.l2, "w") && iguais(g.l2, "y") && iguais(g.l2, "h"), `evento ${n}: duas colunas iguais e alinhadas`, JSON.stringify(g.l2));
      ok(g.l1[0].x === g.l2[0].x && g.l1[2].x + g.l1[2].w === g.l2[1].x + g.l2[1].w, `evento ${n}: as duas linhas têm as mesmas bordas`);
      const t = await conteudo(p);
      for (const s of SO_GESTAO) ok(!t.includes(s), `evento ${n}: o painel do João não mostra “${s}”`);
      // Uma lista de fontes por cartão, sem repetição.
      const fontes = await p.evaluate(() => [...document.querySelectorAll(".cartao")].map((c) => ({ listas: c.querySelectorAll(".fontes").length, itens: [...c.querySelectorAll(".fonte")].map((f) => f.textContent.trim()) })));
      ok(fontes.every((f) => f.listas <= 1 && new Set(f.itens).size === f.itens.length), `evento ${n}: uma lista de fontes por cartão, sem repetição`, JSON.stringify(fontes));
      // Nenhum cartão de indicador vazio.
      const vazios = await p.evaluate(() => [...document.querySelectorAll(".indicador")].filter((c) => !c.querySelector(".indicador-valor")?.textContent.trim()).length);
      ok(vazios === 0, `evento ${n}: nenhum indicador sem valor ou estado`);
      if (n < 7) await proximo(p);
    }
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  /* 3. Contas dos projetos */
  async 3(browser) {
    const { p } = await abrir(browser, APP_REAL);
    await entrar(p);
    const esperado = {
      1: { total: "100%", legenda: "4 de 4 etapas concluídas dentro do prazo", a: "4 de 4 · 100%", b: "Começa em 08/Set." },
      2: { total: "88,9%", legenda: "8 de 9 etapas concluídas dentro do prazo", a: "8 de 9 · 88,9%", b: "Começa em 08/Set." },
      3: { total: "90%", legenda: "9 de 10 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "Começa em 08/Set." },
      4: { total: "91,7%", legenda: "11 de 12 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "2 de 2 · 100%" },
      "4b": { total: "93,3%", legenda: "14 de 15 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "5 de 5 · 100%" },
      5: { total: "94,7%", legenda: "18 de 19 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "9 de 9 · 100%" },
      6: { total: "95%", legenda: "19 de 20 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "10 de 10 · 100%" },
      7: { total: "95%", legenda: "19 de 20 etapas concluídas dentro do prazo", a: "9 de 10 · 90%", b: "10 de 10 · 100%" },
    };
    const conferir = async (chave) => {
      await persona(p, "João");
      await aba(p, "Painel");
      const e = esperado[chave];
      const t = await indicador(p, "Gestão de Prazos");
      ok(t.includes(`${e.total} ${e.legenda}`), `evento ${chave}: consolidado ${e.total} (${e.legenda})`, t.slice(0, 400));
      ok(t.includes(`Cliente A ${e.a}`) && t.includes(`Cliente B ${e.b}`), `evento ${chave}: por projeto, A ${e.a} e B ${e.b}`, t.slice(200, 600));
    };
    await conferir(1);
    ok((await projeto(p, "Cliente A")).includes("4 de 10 etapas concluídas"), "evento 1: Cliente A com 4 de 10 etapas concluídas");
    ok((await indicador(p, "Adoção do Cliente")).includes("Aguardando início do uso."), "evento 1: adoção aguardando o início do uso");
    await proximo(p);
    await p.getByRole("button", { name: "Usar exemplo" }).click();
    await p.waitForSelector(".resposta-evidencia");
    await conferir(2);
    await proximo(p);
    await conferir(3);
    ok((await projeto(p, "Cliente A")).includes("10 de 10 etapas concluídas") && (await projeto(p, "Cliente A")).includes("9 de 10 etapas com prazo vencido concluídas dentro do prazo"), "evento 3: Cliente A fecha com 9 de 10 no prazo");
    ok((await p.locator(".cartao-projeto", { hasText: "Cliente A" }).locator(".etapa-atraso").count()) === 1, "evento 3: uma única etapa atrasada na faixa do Cliente A");
    await proximo(p);
    await conferir(4);
    await aba(p, "Slack");
    await abrirEditor(p);
    await enviar(p);
    await anterior(p);
    await conferir("4b");
    await proximo(p);
    await conferir(5);
    await proximo(p);
    await conferir(6);
    ok((await projeto(p, "Cliente B")).includes("10 de 10 etapas com prazo vencido concluídas dentro do prazo"), "evento 6: Cliente B com 10 de 10 no prazo");
    ok((await p.locator(".cartao-projeto", { hasText: "Cliente B" }).locator(".etapa-atraso").count()) === 0, "evento 6: nenhuma etapa atrasada no Cliente B");
    // Cronogramas: dez etapas por cliente, com nomes genéricos fora da história.
    for (const c of ["A", "B"]) {
      await p.locator(".cartao-projeto", { hasText: `Cliente ${c}` }).locator(".fonte").click();
      const linhas = await p.locator("dialog[open] tbody tr").count();
      const t = await p.locator("dialog[open]").innerText();
      ok(linhas === 10, `cronograma do Cliente ${c}: 10 etapas`, String(linhas));
      ok(/Etapa 1\b/.test(t) && /Etapa 3\b/.test(t), `cronograma do Cliente ${c}: etapas fora da história com nome genérico`);
      if (c === "A") ok(/31\/Ago/.test(t) && /02\/Set/.test(t), "cronograma do Cliente A: teste previsto para 31/Ago e realizado em 02/Set");
      await p.keyboard.press("Escape");
    }
    await proximo(p);
    await conferir(7);
    await p.context().close();
  },

  /* 4. Cliente A: cenários de evidência (IA ativa, modelo substituto) */
  async 4(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await entrar(p);
    await proximo(p);
    ok((await evento(p)) === 2 && /Quinta-feira, 03\/Set/.test(await corpo(p)), "evento 2 em quinta-feira, 03/Set");
    const antes = await conteudo(p);
    ok(limpo(antes).includes(PRIMEIRO_EMAIL), "primeiro item da pergunta do agente com o texto pedido");
    ok((await p.locator(".dia").count()) === 1, "a conversa mostra só o dia do evento");
    await p.getByRole("button", { name: "Ver os 3 e-mails" }).click();
    const emails = await p.locator("dialog[open]").innerText();
    ok(/24\/Ago/.test(emails) && /09h10/.test(emails) && /14h05/.test(emails), "os três e-mails abrem com datas e horas no formato novo");
    await p.keyboard.press("Escape");
    // Antes de qualquer registro, a Maria vê a quinzena aberta.
    await persona(p, "Maria");
    await aba(p, "Painel");
    ok(limpo(await conteudo(p)).includes(QUINZENA), "Maria, evento 2: texto da quinzena aberta");
    ok(!/dois dias úteis/.test(await conteudo(p)), "Maria, evento 2: ainda sem o resumo do atraso");
    await persona(p, "João");
    await aba(p, "Slack");

    // a) Registro de outro cliente: nada muda.
    await usarOutro(p, "Conversa sobre outro cliente");
    let r = await ultimaResposta(p);
    ok(r.includes("A conclusão não mudou.") && r.includes("outro cliente"), "outro cliente: a conclusão não muda", r);
    // b) Mensagem depois do prazo: nada muda.
    await usarOutro(p, "Mensagem enviada depois do prazo");
    r = await ultimaResposta(p);
    ok(r.includes("A conclusão não mudou.") && r.includes("posterior ao prazo"), "depois do prazo: a conclusão não muda", r);
    ok(r.includes("Resumo que a Maria vai receber") && r.includes("Não há registro de aviso anterior, o que não permite concluir que ele não aconteceu."), "sem evidência: o resumo para a Maria reconhece a incerteza", r);
    // c) E-mail só com o prazo.
    {
      const n = await respostas(p);
      const d = p.locator("details.outros-casos");
      await d.locator("li", { hasText: "E-mail que reforça só o prazo" }).getByRole("button", { name: "Usar" }).click();
      await aguardarResposta(p, n);
    }
    r = await ultimaResposta(p);
    ok(r.includes("Prazo reforçado com o cliente."), "só o prazo: conclusão parcial", r);
    // d) Texto sem data: o modelo substituto conclui demais de propósito; a regra em código rebaixa.
    await anexarTexto(p, "conversa.txt", "André, sem a planilha não conseguimos cadastrar os fornecedores na sexta e o teste de segunda atrasa. Preciso dela até quinta, às 12h.");
    r = await ultimaResposta(p);
    ok(r.includes("Aviso registrado, sem data comprovada."), "sem data: a regra rebaixa a conclusão do modelo", r);
    ok(r.includes("não é possível afirmar que foi antes do prazo"), "sem data: o resumo para a Maria diz que a data não aparece");
    // e) Modo defeito: o modelo opina sobre a leitura e atribui causa; a validação retira.
    await modo({ defeito: true });
    await usarExemplo(p);
    await modo({});
    r = await ultimaResposta(p);
    ok(r.includes("Você avisou o cliente antes do prazo."), "exemplo de terça: conclusão confirmada");
    ok(
      r.includes("O registro mostra que você explicou ao André o que dependia da planilha antes de quinta-feira, às 12h. A comunicação aconteceu fora do e-mail do projeto.") && r.includes("O teste continua registrado com dois dias úteis de atraso."),
      "exemplo de terça: texto da conclusão pedido, e o resultado do projeto não muda",
      r,
    );
    ok(r.includes(`Dica: ${DICA_CONVERSA}`), "exemplo de terça: dica da conversa com o texto pedido");
    ok(r.includes(RESUMO_MARIA) && r.includes("Registro apresentado pelo colaborador."), "exemplo de terça: prévia do resumo da Maria com o rótulo curto");
    ok(r.includes("Resposta do modelo de IA, agora"), "resposta ao vivo com etiqueta curta de origem");
    await p.locator(".resposta-evidencia").last().getByRole("button", { name: "Ver o registro" }).click();
    const gaveta = await p.locator("dialog[open]").innerText();
    ok(!/leitura fica como estava|por causa da falta/.test(gaveta), "modo defeito: a validação retirou o veredito e a causa do texto do modelo", gaveta.slice(0, 500));
    ok(/A Maria não vê este arquivo/.test(gaveta), "a gaveta do registro lembra que a Maria não vê o arquivo");
    await p.keyboard.press("Escape");
    semProibidos(await conteudo(p), "conversa do Cliente A");
    await foto(p, "t04-cliente-a");

    // f) Falha do serviço: aviso, nova tentativa e nada perdido.
    const n0 = await respostas(p);
    await modo({ falha: 500 });
    await imagem("terca");
    await p.getByRole("button", { name: "Usar exemplo" }).click();
    await p.waitForSelector(".anexar .falha");
    ok((await respostas(p)) === n0, "falha do serviço: nenhum registro é criado");
    ok((await p.locator(".anexar .falha").getByRole("button").count()) === 1, "falha do serviço: há botão para tentar de novo");
    await modo({});

    // O painel e a Maria leem a mesma conclusão.
    await aba(p, "Painel");
    const prazos = await indicador(p, "Gestão de Prazos");
    ok(prazos.includes(OBS_2), "painel do João, evento 2: observação com o texto pedido", prazos);
    ok(prazos.includes(`Dica ${DICA_FORMALIZAR}`), "painel do João, evento 2: dica com o texto pedido");
    await proximo(p);
    ok(/Sexta-feira, 04\/Set/.test(await corpo(p)), "evento 3 em sexta-feira, 04/Set");
    const maria = limpo(await conteudo(p));
    ok(maria.includes(RESUMO_MARIA), "Maria, evento 3: resumo com o texto pedido", maria.slice(0, 600));
    ok(!/whatsapp|Sem ela, não conseguimos/i.test(maria), "Maria: sem o arquivo, sem a conversa e sem o canal");
    ok(erros.filter((e) => !/500|Failed to load resource/.test(e)).length === 0, "sem erros de console além da falha simulada", erros.join(" | "));
    await p.context().close();

    // Com o aviso não confirmado, a dica e o resumo mudam.
    const b = await abrir(browser, APP);
    await entrar(b.p);
    await proximo(b.p);
    await usarOutro(b.p, "Mensagem enviada depois do prazo");
    await aba(b.p, "Painel");
    const t = await indicador(b.p, "Gestão de Prazos");
    ok(t.includes("Você informou o prazo desde o primeiro e-mail. A explicação do que dependia dele só aparece depois do prazo.") && !t.includes("Você havia comunicado"), "sem evidência: o painel não afirma o aviso anterior", t);
    ok(t.includes("Ao pedir um dado ao cliente, explique já no primeiro e-mail o que depende do prazo."), "sem evidência: a dica é outra");
    await proximo(b.p);
    const m = limpo(await conteudo(b.p));
    ok(m.includes("Em acompanhamento") && m.includes("Acompanhar a próxima entrega comparável"), "sem evidência: a Maria acompanha a próxima entrega, sem conversa formal", m.slice(0, 500));
    await b.p.context().close();
  },

  /* 5. Usar a IA não penaliza: cenários A, B e C */
  async 5(browser) {
    await modo({});
    const visoes = {};
    for (const [nome, acao] of [
      ["A: escreveu sozinho", async (p) => escreverEEnviar(p, PROPRIO, null)],
      ["B: aceitou a sugestão", async (p) => escreverEEnviar(p, null, null)],
      [
        "C: editou a sugestão",
        async (p) => {
          await abrirEditor(p);
          const sugestao = await p.locator("#email-corpo").inputValue();
          await p.locator("#email-corpo").fill(sugestao.replace("Obrigado. João", "Fico à disposição para ajudar com o formato do arquivo. Obrigado, João"));
          await enviar(p);
        },
      ],
    ]) {
      const { p, erros } = await abrir(browser, APP);
      await ateOClienteB(p);
      ok(limpo(await conteudo(p)).includes(MSG_CLIENTE_B), `${nome}: mensagem inicial do evento 4 com o texto pedido`);
      await acao(p);
      const v = {};
      await anterior(p);
      await aba(p, "Painel");
      v.joao4 = await indicador(p, "Gestão de Prazos");
      await aba(p, "Slack");
      v.slack4 = limpo(await p.locator(".slack-mensagens").innerText()).replace(/E-mail enviado ao Bruno \(envio simulado\)\..*?Abrir o e-mail enviado/, "");
      await proximo(p);
      await persona(p, "Maria");
      await aba(p, "Painel");
      v.maria5 = limpo(await conteudo(p));
      await proximo(p);
      await p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
      v.maria6 = limpo(await conteudo(p)).replace(/E-mail enviado ao Bruno \(simulado\)/g, "");
      await proximo(p);
      await p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
      v.lideranca = limpo(await conteudo(p));
      visoes[nome] = v;
      ok(v.joao4.includes(RECONHECIMENTO), `${nome}: reconhecimento com o texto pedido`, v.joao4);
      ok(v.joao4.includes(`Dica ${DICA_ENGENHARIA}`), `${nome}: dica sobre a Engenharia, voltada para a frente`);
      ok(v.maria6.includes(REC_PONTUAL) && v.maria6.includes(JOAO_6), `${nome}: recomendação de autonomia com acompanhamento pontual`);
      ok(v.lideranca.includes("10 de 14"), `${nome}: a liderança conta o caso como feedback aplicado`);
      const tudo = Object.values(v).join(" ");
      const origem = tudo.match(/apoio|sugestão do agente|escrito pelo João|sozinho|aceitou|editou/i);
      ok(!origem, `${nome}: nenhuma tela registra como o e-mail foi escrito`, origem ? tudo.slice(Math.max(0, origem.index - 80), origem.index + 80) : "");
      ok(erros.length === 0, `${nome}: sem erros de console`, erros.join(" | "));
      await p.context().close();
    }
    const [a, b, c] = Object.values(visoes);
    for (const k of ["joao4", "slack4", "maria5", "maria6", "lideranca"]) {
      ok(a[k] === b[k], `A e B têm exatamente o mesmo texto em ${k}`, `${a[k].slice(0, 150)} <> ${b[k].slice(0, 150)}`);
      ok(b[k] === c[k], `B e C têm exatamente o mesmo texto em ${k}`, `${b[k].slice(0, 150)} <> ${c[k].slice(0, 150)}`);
    }
  },

  /* 6. Comunicação inadequada */
  async 6(browser) {
    await modo({});
    {
      const { p, erros } = await abrir(browser, APP);
      await ateOClienteB(p);
      await abrirEditor(p);
      await p.locator("#email-corpo").fill(URGENTE);
      await salvar(p);
      const rev = limpo(await p.locator(".revisao").innerText());
      ok(rev.includes("Sugestão de revisão") && rev.includes("Resposta do modelo de IA, agora"), "rascunho sem prazo e sem dependência: o agente propõe revisão");
      ok((await p.getByRole("button", { name: "Aplicar sugestão" }).count()) === 1 && (await p.getByRole("button", { name: "Editar", exact: true }).count()) === 1 && (await p.getByRole("button", { name: "Manter o meu texto" }).count()) === 1, "a revisão oferece aplicar, editar ou manter");
      await p.getByRole("button", { name: "Manter o meu texto" }).click();
      await enviar(p);
      await anterior(p);
      await aba(p, "Painel");
      const t = await indicador(p, "Gestão de Prazos");
      ok(t.includes("O teste do Cliente B aconteceu na data combinada. No seu e-mail ao Bruno, faltou explicar o que dependia do recebimento da planilha."), "inadequado: o painel separa o resultado do projeto do que faltou no e-mail", t);
      ok(t.includes(`Dica ${DICA_DEPENDENCIAS}`), "inadequado: dica com o texto pedido");
      ok(!t.includes("Você comunicou ao Bruno o prazo"), "inadequado: sem o reconhecimento do e-mail adequado");
      ok(t.includes("Cliente B 5 de 5 · 100%"), "inadequado: o Cliente B cumpre o prazo do mesmo jeito");
      await proximo(p);
      await proximo(p);
      await persona(p, "Maria");
      const m = limpo(await conteudo(p));
      ok(m.includes("João e Maria conduzem juntos o planejamento da próxima implantação."), "inadequado: a recomendação passa a ser o planejamento conjunto", m.slice(0, 800));
      ok(m.includes("Um único e-mail não define o desempenho do João."), "inadequado: a recomendação lembra que um e-mail não define o desempenho");
      ok(m.includes("Concluiu as 10 etapas do Cliente B dentro do prazo."), "inadequado: o histórico do projeto continua contando a favor");
      ok(/RECOMENDADO/i.test(limpo(await p.locator(".escolha", { hasText: "João e Maria conduzem juntos" }).innerText())), "inadequado: a opção recomendada é a terceira");
      await proximo(p);
      const l = limpo(await conteudo(p));
      ok(l.includes("9 de 14"), "inadequado: a liderança conta o caso como dificuldade ainda presente", l.slice(0, 900));
      ok(erros.length === 0, "sem erros de console", erros.join(" | "));
      await p.context().close();
    }
    {
      // Prazo errado: o agente aponta; se o João mantiver, a dica é conferir a data.
      const { p } = await abrir(browser, APP);
      await ateOClienteB(p);
      await abrirEditor(p);
      await p.locator("#email-corpo").fill(SEXTA);
      await salvar(p);
      const rev = limpo(await p.locator(".revisao").innerText());
      ok(/17\/Set/.test(rev) && rev.includes("Por que cada mudança"), "prazo errado: a revisão corrige a data com a fonte do cronograma", rev.slice(0, 500));
      semProibidos(rev, "revisão do e-mail");
      await p.getByRole("button", { name: "Manter o meu texto" }).click();
      await enviar(p);
      await anterior(p);
      await aba(p, "Painel");
      const t = await indicador(p, "Gestão de Prazos");
      ok(t.includes("é diferente do cronograma, que diz quinta, 17/Set, às 12h"), "prazo errado mantido: o painel mostra a divergência com o cronograma", t);
      await p.context().close();
    }
    {
      // Explicou a dependência, faltou a data: parcial. Aplicar a sugestão leva ao mesmo resultado de um e-mail adequado.
      const { p } = await abrir(browser, APP);
      await ateOClienteB(p);
      await abrirEditor(p);
      await p.locator("#email-corpo").fill(SEM_PRAZO);
      await salvar(p);
      await p.getByRole("button", { name: "Manter o meu texto" }).click();
      await enviar(p);
      await anterior(p);
      await aba(p, "Painel");
      const t = await indicador(p, "Gestão de Prazos");
      ok(t.includes("Você explicou ao Bruno o que dependia do recebimento da planilha. Faltou a data limite para o envio."), "parcial: reconhece o que foi comunicado e diz o que faltou", t);
      ok(t.includes("Na próxima solicitação, informe também a data e a hora limite para o envio dos dados."), "parcial: dica sobre a data limite");
      await proximo(p);
      await proximo(p);
      await persona(p, "Maria");
      ok(limpo(await conteudo(p)).includes("com revisão prévia do cronograma pela Maria"), "parcial: recomendação com revisão prévia do cronograma");
      await p.context().close();
    }
  },

  /* 7. Navegação depois do envio */
  async 7(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await ateOClienteB(p);
    ok((await p.getByRole("button", { name: /Próximo evento/ }).isDisabled()) && /simule o envio/.test(await corpo(p)), "antes do envio: o roteiro pede a simulação do envio");
    await abrirEditor(p);
    await p.locator("#email-corpo").fill(PROPRIO);
    // Falha no registro do envio: o rascunho fica, nada é enviado e há nova tentativa.
    await modo({ falha: 500 });
    await p.getByRole("button", { name: "Simular envio" }).click();
    await p.waitForSelector(".editor .falha");
    ok((await evento(p)) === 4, "falha no envio: a demonstração continua no evento 4");
    ok((await p.locator("#email-corpo").inputValue()) === PROPRIO, "falha no envio: o rascunho é preservado");
    ok(/Seu rascunho está preservado e nada foi enviado/.test(await p.locator(".editor .falha").innerText()), "falha no envio: a mensagem diz que nada foi enviado");
    ok((await p.locator(".editor .falha").getByRole("button").count()) === 1, "falha no envio: há botão para tentar de novo");
    // Nova tentativa, agora com o modelo lento: aparece o estado de carregamento e, em seguida, o evento 5.
    await modo({ atraso: 1500 });
    await p.locator(".editor .falha").getByRole("button").click();
    await p.waitForSelector(".revisao .pendente");
    ok(/Registrando o envio/.test(await p.locator(".revisao .pendente").innerText()), "envio em andamento: estado de carregamento visível");
    ok(await p.getByRole("button", { name: "Simular envio" }).isDisabled(), "envio em andamento: o botão fica desabilitado");
    await p.waitForFunction(() => /Evento 5 de 7/.test(document.querySelector(".roteiro")?.textContent ?? ""), null, { timeout: 30000 });
    await modo({});
    ok((await evento(p)) === 5, "depois do envio: a demonstração vai direto para o evento 5, sem outro clique");
    ok((await p.locator(".aba[aria-current='page']").innerText()) === "Painel" && (await p.locator(".perspectiva-opcao[aria-pressed='true']").innerText()).includes("João"), "depois do envio: abre o painel do João");
    const aviso = p.locator(".aviso-passageiro");
    ok((await aviso.count()) === 1 && limpo(await aviso.innerText()).includes("E-mail enviado. O registro foi atualizado.") && (await aviso.getAttribute("role")) === "status", "depois do envio: confirmação curta, anunciada a leitores de tela");
    ok(limpo(await corpo(p)).includes(TITULO_5.replace(". ", ". ")), "depois do envio: título do evento 5");
    ok((await p.evaluate(() => scrollY)) === 0, "depois do envio: a página abre no topo");
    await foto(p, "t07-apos-envio", false);
    // O evento anterior continua visitável, com o e-mail enviado e sem editor aberto.
    await anterior(p);
    ok((await evento(p)) === 4, "o evento 4 pode ser revisitado");
    await aba(p, "Slack");
    const s4 = limpo(await conteudo(p));
    ok(s4.includes("E-mail enviado ao Bruno (envio simulado).") && s4.includes("Se chegar depois, teremos que remarcar o teste."), "evento 4 revisitado: mostra o e-mail que foi enviado");
    ok(s4.includes("Os registros não mostram se o e-mail teve relação com o prazo cumprido."), "evento 4 revisitado: o resultado do projeto fica separado do e-mail");
    ok((await p.locator(".editor").count()) === 0 && !(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled()), "evento 4 revisitado: sem editor aberto e com o próximo evento liberado");
    ok((await p.locator(".aviso-passageiro").count()) === 0, "a confirmação some ao navegar");
    await proximo(p);
    ok((await evento(p)) === 5, "volta ao evento 5 normalmente");
    ok(erros.filter((e) => !/500|Failed to load resource/.test(e)).length === 0, "sem erros de console além da falha simulada", erros.join(" | "));
    await p.context().close();
  },

  /* 8. Consistência entre eventos */
  async 8(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await ateOClienteB(p);
    await escreverEEnviar(p, null, null);
    await proximo(p);
    await persona(p, "Maria");
    await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
    await proximo(p);
    // De volta ao começo: nada do que aconteceu depois aparece.
    for (let i = 0; i < 6; i++) await anterior(p);
    ok((await evento(p)) === 1, "voltou ao evento 1");
    const t1 = await varrerEvento(p, { comFontes: false });
    ok(limpo(t1).includes(FOCO_1), "evento 1: foco com o texto pedido");
    ok(/Sexta-feira, 21\/Ago/.test(t1), "evento 1: sexta-feira, 21/Ago");
    for (const futuro of ["02/Set", "dois dias úteis", "Bruno", "38%", "82%", "Decisão registrada", "E-mail enviado", "Dica"]) ok(!t1.includes(futuro), `evento 1: sem informação futura (“${futuro}”)`);
    ok((await p.locator(".indicador .dica").count()) === 0, "evento 1: nenhuma dica antes de haver feedback");
    await aba(p, "Slack");
    ok((await p.locator(".resposta-evidencia").count()) === 0 && (await p.getByRole("button", { name: "Usar exemplo" }).count()) === 0, "evento 1: sem registro e sem opção de anexar");
    // Evento 2: o registro continua lá e ainda pode receber outros.
    await proximo(p);
    ok((await p.locator(".resposta-evidencia").count()) === 1 && (await p.getByRole("button", { name: "Usar exemplo" }).count()) === 1, "evento 2: o registro anexado continua e ainda é possível anexar");
    const t2 = await varrerEvento(p, { comFontes: false });
    for (const futuro of ["Bruno", "38%", "82%", "Decisão registrada"]) ok(!t2.includes(futuro), `evento 2: sem informação futura (“${futuro}”)`);
    // Evento 3: o Slack do João mostra só a mensagem de sexta-feira, 04/Set.
    await proximo(p);
    await persona(p, "João");
    await aba(p, "Slack");
    const dias = await p.locator(".dia").allInnerTexts();
    ok(dias.length === 1 && limpo(dias[0]) === "Sexta-feira, 04/Set", "evento 3: Slack do João só com o dia do evento", dias.join("|"));
    ok((await p.locator(".slack-mensagens .msg").count()) === 1, "evento 3: uma única mensagem nova, sem conversas anteriores");
    const s3 = limpo(await conteudo(p));
    ok(s3.includes(RESUMO_MARIA) && s3.includes(`Dica: ${DICA_CONVERSA}`), "evento 3: a mensagem traz o que foi registrado, o resumo da Maria e a dica", s3);
    ok((await p.getByRole("button", { name: "Usar exemplo" }).count()) === 0 && (await p.locator("#conteudo details").count()) === 0, "evento 3: sem anexar e sem conversas recolhidas");
    // Evento 4 já enviado; evento 5 e seguintes coerentes com o envio.
    await proximo(p);
    const dias4 = (await p.locator(".dia").allInnerTexts()).map(limpo);
    ok(dias4.join("|") === "Segunda-feira, 14/Set|Segunda-feira, 21/Set", "evento 4: Slack com os dois dias do evento", dias4.join("|"));
    await proximo(p);
    await aba(p, "Slack");
    const dias5 = (await p.locator(".dia").allInnerTexts()).map(limpo);
    ok(dias5.join("|") === "Sexta-feira, 16/Out", "evento 5: Slack só com o dia da primeira medição", dias5.join("|"));
    await proximo(p);
    await persona(p, "João");
    await aba(p, "Slack");
    const s6 = limpo(await conteudo(p));
    ok(s6.includes("Você conduz a próxima implantação, do planejamento ao início do uso."), "evento 6: o João recebe no Slack o efeito da decisão da Maria", s6);
    await aba(p, "Painel");
    ok(limpo(await p.locator(".foco").innerText()).includes("Você conduz a próxima implantação"), "evento 6: o foco do João reflete a decisão");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  /* 9. A história da adoção */
  async 9(browser) {
    const { p, erros, api } = await abrir(browser, APP_REAL);
    await ateOClienteB(p, { vivo: false });
    await aba(p, "Painel");
    ok((await indicador(p, "Adoção do Cliente")).includes("Aguardando início do uso."), "antes do uso: “Aguardando início do uso.”");
    await aba(p, "Slack");
    await abrirEditor(p);
    await enviar(p);
    const n = api.length;
    ok(limpo(await p.locator(".roteiro").innerText()).includes(TITULO_5), "evento 5: título pedido", await p.locator(".roteiro").innerText());
    ok(/Sexta-feira, 16\/Out/.test(await corpo(p)), "evento 5: sexta-feira, 16/Out");
    let a = await indicador(p, "Adoção do Cliente");
    ok(a.includes("38% 19 de 50 usuários habilitados realizaram um pedido de compra."), "evento 5: 19 de 50, 38%", a);
    ok(a.includes("Meta acordada com o Cliente B: 75%."), "evento 5: meta de 75%");
    ok(a.includes("Durante o treinamento presencial, você percebeu a ausência de alguns participantes e procurou o Bruno por iniciativa própria."), "evento 5: a iniciativa do João é reconhecida");
    ok(a.includes(`Dica ${DICA_ADOCAO}`), "evento 5: dica com o texto pedido");
    ok(!/82%|41 de 50|p\.p\./.test(a), "evento 5: a segunda medição ainda não aparece");
    await p.locator(".indicador", { hasText: "Adoção do Cliente" }).locator(".fonte", { hasText: "E-mail do João" }).click();
    const emails = limpo(await p.locator("dialog[open]").innerText());
    ok(/13\/Out/.test(emails) && /16h42/.test(emails) && /14\/Out/.test(emails) && /09h12/.test(emails), "e-mails da adoção: 13/Out às 16h42 e 14/Out às 09h12", emails.slice(0, 300));
    ok(emails.includes("Utilização do sistema pelo time") && emails.includes("Percebi que algumas pessoas que esperávamos no treinamento não compareceram."), "e-mails da adoção: assunto e conteúdo do e-mail do João");
    ok(emails.includes("Já enviei a comunicação para todos os usuários hoje cedo."), "e-mails da adoção: resposta do Bruno");
    await p.keyboard.press("Escape");
    await p.locator(".indicador", { hasText: "Adoção do Cliente" }).locator(".fonte", { hasText: "Dados de utilização" }).click();
    const uso = limpo(await p.locator("dialog[open]").innerText());
    ok(/03\/Out/.test(uso) && /16\/Out/.test(uso) && uso.includes("19 de 50") && !uso.includes("41 de 50"), "dados de utilização no evento 5: só a primeira medição (03/Out a 16/Out)", uso.slice(0, 400));
    await p.keyboard.press("Escape");
    await aba(p, "Slack");
    const s5 = limpo(await conteudo(p));
    ok(s5.includes("João, a primeira medição do Cliente B fechou em 38%, abaixo da meta de 75%. Vi que você já havia procurado o Bruno após o treinamento presencial"), "evento 5: mensagem do agente reconhece a iniciativa", s5);
    await persona(p, "Maria");
    await aba(p, "Painel");
    const m5 = limpo(await conteudo(p));
    ok(m5.includes("João já havia procurado o cliente por iniciativa própria.") && m5.includes("Demais 9 colaboradores"), "evento 5: a Maria vê a iniciativa no resumo da equipe", m5.slice(0, 500));
    await persona(p, "João");
    await proximo(p);
    await persona(p, "João");
    await aba(p, "Painel");
    a = await indicador(p, "Adoção do Cliente");
    ok(a.includes("82% +44 p.p. 41 de 50 usuários habilitados realizaram um pedido de compra."), "evento 6: 41 de 50, 82%, +44 p.p.", a);
    ok(a.includes("1ª medição · 16/Out") && a.includes("19 de 50 · 38%") && a.includes("2ª medição · 30/Out") && a.includes("41 de 50 · 82%"), "evento 6: as duas medições lado a lado");
    await p.locator(".indicador", { hasText: "Adoção do Cliente" }).locator(".fonte", { hasText: "Dados de utilização" }).click();
    const uso2 = limpo(await p.locator("dialog[open]").innerText());
    ok(/17\/Out/.test(uso2) && /30\/Out/.test(uso2) && uso2.includes("41 de 50"), "dados de utilização no evento 6: segunda medição (17/Out a 30/Out)");
    await p.keyboard.press("Escape");
    await proximo(p);
    const tudo = `${a} ${s5} ${m5} ${limpo(await conteudo(p))}`;
    ok(!/(graças a|por causa d|devido a)[^.]{0,50}(comunicado|iniciativa|e-mail do João)/i.test(tudo), "nenhuma tela afirma que a iniciativa causou o aumento");
    ok(!/treinamento on-?line|webinar|gravação do treinamento|Financeiro/i.test(tudo), "a história antiga da adoção foi removida");
    ok(api.slice(n).filter((x) => x.startsWith("POST")).length === 0, "eventos 5 a 7: nenhuma chamada de IA", api.slice(n).join(", "));
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  /* 10. A experiência da gestora */
  async 10(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await entrar(p);
    await proximo(p);
    await usarExemplo(p);
    await proximo(p);
    // Evento 3
    let t = limpo(await conteudo(p));
    ok(t.includes("Minha equipe") && /10 colaboradores/.test(t), "evento 3: Minha equipe, 10 colaboradores", t.slice(0, 300));
    ok(t.includes(RESUMO_MARIA) && t.includes("Registro apresentado pelo colaborador."), "evento 3: resumo do João e rótulo curto do registro");
    ok(t.includes("Demais 9 colaboradores Nenhuma intervenção necessária neste momento."), "evento 3: demais 9 colaboradores sem intervenção", t.slice(-300));
    ok((await p.locator(".equipe-lista > li").count()) === 2, "evento 3: só o João e a linha agregada, sem outros nomes");
    await p.getByRole("button", { name: "Ver detalhes" }).click();
    const resumos = await p.locator(".relatorio details > summary").allInnerTexts();
    ok(resumos.map(limpo).join("|") === "Indicadores e comportamentos observados|Referências internas por senioridade", "evento 3: os dois expansíveis do relatório, com o nome novo", resumos.join("|"));
    ok((await p.locator(".relatorio details details").count()) === 0, "evento 3: nenhum expansível dentro de outro");
    await p.locator(".relatorio details > summary", { hasText: "Indicadores e comportamentos observados" }).click();
    const det = limpo(await p.locator(".relatorio").innerText());
    ok(det.includes("Gestão de Prazos") && det.includes("Adoção do Cliente") && det.includes("9 de 10"), "evento 3: indicadores e comportamentos em lista única");
    await p.locator(".relatorio .fonte", { hasText: "Registro anexado pelo João" }).first().click();
    const reg = limpo(await p.locator("dialog[open]").innerText());
    ok(reg.includes("Registro apresentado pelo colaborador") && !/Sem ela, não conseguimos|whatsapp|\.png/i.test(reg), "evento 3: a Maria abre a fonte e vê só o resumo, nunca o arquivo", reg);
    await p.keyboard.press("Escape");
    await aba(p, "Slack");
    ok((await p.locator(".slack-mensagens .msg").count()) === 1 && limpo(await conteudo(p)).includes("Maria, o resumo da sua equipe de 10 colaboradores"), "evento 3: uma mensagem do agente para a Maria, com a equipe de 10");
    await aba(p, "Painel");
    await foto(p, "t10-maria-evento3");

    // Evento 6
    await proximo(p);
    await escreverEEnviar(p, null, null);
    await proximo(p);
    ok(limpo(await p.locator(".roteiro").innerText()).includes(TITULO_6), "evento 6: pergunta pedida no título");
    t = limpo(await conteudo(p));
    ok(/10 colaboradores 1 decisão pendente 9 colaboradores sem necessidade de intervenção imediata/.test(t), "evento 6: 10 colaboradores, 1 decisão pendente, 9 sem necessidade de intervenção imediata", t.slice(0, 300));
    ok(t.includes(JOAO_6) && t.includes("Ação: Avaliar autonomia na próxima implantação"), "evento 6: situação e ação do João com os textos pedidos");
    ok(t.includes(REC_PONTUAL), "evento 6: recomendação");
    for (const s of [
      "Concluiu as 10 etapas do Cliente B dentro do prazo.",
      "Comunicou corretamente o prazo e as dependências do projeto, aplicando o aprendizado do Cliente A.",
      "Identificou uma possível barreira à adoção durante o treinamento presencial e tomou a iniciativa de investigá-la com o cliente.",
      "A utilização passou de 38% para 82% na medição seguinte, superando a meta de 75%.",
    ])
      ok(t.includes(s), `evento 6, por quê: “${s.slice(0, 50)}…”`);
    ok(t.includes("Ponto de atenção Os resultados refletem duas implantações. A próxima experiência permitirá observar se os comportamentos se mantêm em um novo contexto."), "evento 6: ponto de atenção com o texto pedido", t.slice(600, 1400));
    const opcoes = (await p.locator(".escolha strong").allInnerTexts()).map(limpo);
    ok(
      opcoes.join("|") ===
        "João conduz a próxima implantação com acompanhamento pontual.|João conduz a próxima implantação com revisão prévia do cronograma pela Maria.|João e Maria conduzem juntos o planejamento da próxima implantação.|Manter o nível atual de acompanhamento.",
      "evento 6: as quatro opções de decisão",
      opcoes.join("|"),
    );
    ok(t.includes("A decisão é sua."), "evento 6: a decisão é da Maria");
    await foto(p, "t10-maria-evento6");
    // A Maria pode discordar da recomendação.
    await p.locator(".escolha", { hasText: "revisão prévia do cronograma" }).locator("input").check();
    await p.getByRole("button", { name: "Registrar decisão" }).click();
    t = limpo(await conteudo(p));
    ok(t.includes("Decisão registrada: João conduz a próxima implantação com revisão prévia do cronograma pela Maria."), "a Maria registra uma decisão diferente da recomendada", t.slice(0, 500));
    ok(/10 colaboradores 1 situação em acompanhamento 9 colaboradores sem necessidade/.test(t), "depois da decisão: nenhuma decisão pendente na equipe");
    await persona(p, "João");
    ok(limpo(await p.locator(".foco").innerText()).includes("Antes de combinar o cronograma com o cliente, a Maria revisa com você as datas e as dependências."), "depois da decisão: o foco do João muda");
    const joao = await conteudo(p);
    for (const s of SO_GESTAO.filter((x) => x !== "Recomendação")) ok(!joao.includes(s), `o João não vê “${s}”`);
    // Evidência alterada depois da decisão: a decisão pede reconfirmação.
    await anterior(p);
    await anterior(p);
    await aba(p, "Slack");
    await p.getByRole("button", { name: /Refazer o e-mail/ }).click();
    await p.waitForSelector("#email-corpo");
    await p.locator("#email-corpo").fill(URGENTE);
    await enviar(p);
    await proximo(p);
    await persona(p, "Maria");
    await aba(p, "Painel");
    t = limpo(await conteudo(p));
    ok(t.includes("As evidências mudaram depois da sua decisão anterior.") && t.includes("Reconfirmar a decisão de autonomia"), "evidência alterada: a decisão antiga pede reconfirmação", t.slice(0, 700));
    ok(t.includes("João e Maria conduzem juntos o planejamento da próxima implantação.") && !t.includes("Decisão registrada:"), "evidência alterada: a recomendação é recalculada e nada fica como decidido");
    await persona(p, "João");
    ok(!limpo(await p.locator(".foco").innerText()).includes("a Maria revisa com você"), "evidência alterada: o João deixa de ver o efeito da decisão antiga");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  /* 11. A experiência da liderança */
  async 11(browser) {
    const { p, erros, api } = await abrir(browser, APP_REAL);
    await ateOClienteB(p, { vivo: false });
    await abrirEditor(p);
    await enviar(p);
    await proximo(p);
    await persona(p, "Maria");
    await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
    await proximo(p);
    const n = api.length;
    ok((await evento(p)) === 7 && (await p.locator(".perspectiva-opcao[aria-pressed='true']").innerText()).includes("Liderança"), "evento 7 abre na visão da liderança");
    await p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
    const t = limpo(await conteudo(p));
    ok(t.includes(`10 de 14 ${LIDERANCA_APLICACAO}`), "progresso depois do feedback com o texto pedido", t.slice(0, 900));
    ok(!/10 de 14 10 de 14/.test(t), "o número não aparece repetido na frase");
    ok(t.includes("44 pessoas em 4 equipes"), "44 pessoas em 4 equipes");
    const maria = limpo(await p.locator("table tr", { hasText: "Maria" }).first().innerText());
    ok(/Maria 10\b/.test(maria), "a equipe da Maria aparece com 10 pessoas", maria);
    const somas = await p.evaluate(() => {
      const linhas = [...document.querySelectorAll(".lideranca-equipes tbody tr")].map((tr) => [...tr.querySelectorAll("th,td")].map((c) => c.textContent.trim()));
      const equipes = linhas.filter((l) => !/Implantação|Total/.test(l[0]));
      const total = linhas.find((l) => /Implantação|Total/.test(l[0]));
      return { soma: equipes.reduce((s, l) => s + Number(l[1]), 0), total: total ? Number(total[1]) : null, n: equipes.length, fecha: equipes.every((l) => Number(l[1]) === Number(l[2]) + Number(l[3]) + Number(l[4])) };
    });
    ok(somas.n === 4 && somas.soma === 44 && somas.total === 44, "a tabela por equipe soma 44, com a linha de total", JSON.stringify(somas));
    ok(somas.fecha, "em cada equipe, as três categorias somam o total de pessoas");
    ok(t.includes(PADRAO), "o padrão dos 12 atrasos continua, com o texto pedido");
    ok(/não uma causa comprovada/.test(t), "o padrão é apresentado como coincidência, não como causa");
    ok(/projetos, não (de )?pessoas|não tem relação com o tamanho da equipe/i.test(t), "fica claro que os 12 atrasos são projetos, não pessoas", (t.match(/.{80}12 atrasos.{120}/) ?? [""])[0]);
    ok((await p.locator(".gargalo table tbody tr").count()) === 12, "a lista traz os 12 atrasos");
    ok((await p.locator(".medida").count()) === 5, "as cinco medidas do piloto continuam");
    for (const s of ["Tempo até o feedback útil", "Percepção dos colaboradores sobre utilidade e justiça dos feedbacks", "Tempo gasto pelos gestores com gestão de desempenho", "Aplicação do feedback na oportunidade comparável seguinte", "Sucesso após a ampliação de autonomia"]) ok(t.includes(s), `medida: ${s}`);
    ok(t.includes("Aprendizado aplicado: no Cliente B, o e-mail do João informou o prazo e explicou o que dependia dele."), "a medida de aplicação usa o rótulo novo");
    const rank = t.replace("sem ranking e sem nota", "").replace("não um ranking de equipes", "").match(/ranking de|nota de desempenho|distribuição forçada/i);
    ok(!rank, "sem ranking, nota ou distribuição forçada", rank ? t.slice(Math.max(0, rank.index - 100), rank.index + 100) : "");
    semProibidos(t, "visão da liderança");
    await p.getByRole("button", { name: "Encaminhar proposta para validação" }).click();
    ok(/encaminhada/i.test(limpo(await conteudo(p))), "a proposta de processo pode ser encaminhada (ação simulada)");
    ok(await p.locator(".aba", { hasText: "Slack" }).isDisabled(), "a liderança não tem conversa no Slack");
    ok(api.slice(n).filter((x) => x.startsWith("POST")).length === 0, "nenhuma chamada de IA na visão da liderança");
    await foto(p, "t11-lideranca");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  /* 12. Estado da IA e respostas gravadas */
  async 12(browser) {
    await modo({});
    await pedidosAoModelo();
    // Como publicado: IA inativa.
    const { p, erros, api } = await abrir(browser, APP_REAL);
    ok((await (await fetch(`${APP_REAL}/api/status`)).json()).ia === "inativa", "publicação padrão: /api/status responde IA inativa");
    ok((await p.locator(".selo-ia").count()) === 1 && limpo(await p.locator(".selo-ia").innerText()) === "IA Inativa", "abertura: um único indicador, “IA Inativa”");
    await entrar(p);
    ok((await p.locator(".selo-ia").count()) === 1, "na demonstração: um único indicador global de IA");
    await proximo(p);
    ok(await p.getByRole("button", { name: "Anexar evidência própria" }).isDisabled(), "IA inativa: anexar evidência própria fica desabilitado");
    ok((await p.locator("details.outros-casos").count()) === 0, "IA inativa: só o exemplo está disponível");
    await p.getByRole("button", { name: "Usar exemplo" }).click();
    await p.waitForSelector(".resposta-evidencia");
    let r = await ultimaResposta(p);
    ok(r.includes("Resposta gravada") && !/agora/.test(r.split("Resposta gravada")[1] ?? ""), "IA inativa: a resposta é marcada como gravada, nunca como feita agora", r.slice(-200));
    ok(r.includes("Você avisou o cliente antes do prazo.") && r.includes(RESUMO_MARIA), "IA inativa: a resposta gravada passa pela mesma regra e gera a mesma conclusão");
    ok(await p.getByRole("button", { name: "Exemplo anexado" }).isDisabled(), "IA inativa: o exemplo só entra uma vez");
    await proximo(p);
    await proximo(p);
    await abrirEditor(p);
    ok((await p.locator("#email-corpo").getAttribute("readonly")) !== null, "IA inativa: o e-mail de exemplo é somente leitura");
    ok(limpo(await p.locator(".editor").innerText()).includes("IA inativa: e-mail de exemplo, somente leitura."), "IA inativa: aviso curto no editor");
    ok(/E-MAIL DE EXEMPLO/i.test(await p.locator(".editor .etiqueta").innerText()), "IA inativa: etiqueta “E-mail de exemplo”");
    await p.getByRole("button", { name: "Salvar rascunho" }).click();
    await p.waitForFunction(() => /Pronto para enviar/.test(document.querySelector(".revisao")?.textContent ?? ""));
    ok(limpo(await p.locator(".revisao").innerText()).includes("Resposta gravada"), "IA inativa: a revisão do e-mail de exemplo é marcada como gravada");
    await enviar(p);
    ok(api.filter((a) => a.startsWith("POST")).length === 0, "IA inativa: nenhuma chamada às rotas de IA em todo o fluxo", api.join(", "));
    ok((await pedidosAoModelo()).length === 0, "IA inativa: nenhum pedido chegou a um modelo");
    // As explicações técnicas ficam em "Sobre a demonstração".
    await p.getByRole("button", { name: "Sobre a demonstração" }).click();
    const sobre = limpo(await p.locator("dialog[open]").innerText());
    ok(sobre.includes("IA Inativa") && /respostas gravadas em 13\/Dez, fora deste site/.test(sobre), "Sobre: explica a IA inativa e como as respostas gravadas foram obtidas", sobre.slice(600, 1300));
    ok(sobre.includes("Usar o agente não conta contra ninguém."), "Sobre: usar o agente não conta contra ninguém");
    ok(/três pontos/.test(sobre) && /Nenhuma outra tela chama o modelo/.test(sobre), "Sobre: a IA ao vivo fica em três pontos");
    await p.keyboard.press("Escape");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();

    // As rotas recusam quando a IA está desligada, e validam a entrada antes.
    const corpoRev = { sessao: "sessao-de-teste-1", modo: "revisar", leitura: "inicial", corpo: "Bruno, envie a planilha." };
    const rev = await fetch(`${APP_REAL}/api/revisao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpoRev) });
    ok(rev.status === 503, "IA inativa: /api/revisao responde 503", String(rev.status));
    const ev = await fetch(`${APP_REAL}/api/evidencia`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessao: "sessao-de-teste-1", leitura: "inicial", entrada: { tipo: "texto", nome: "a.txt", texto: "André, preciso da planilha." } }) });
    ok(ev.status === 503, "IA inativa: /api/evidencia responde 503", String(ev.status));
    const ruim = await fetch(`${APP_REAL}/api/revisao`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...corpoRev, modo: "outro" }) });
    ok(ruim.status === 400, "entrada malformada: 400, mesmo com a IA desligada", String(ruim.status));
    const grande = await fetch(`${APP}/api/evidencia`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sessao: "sessao-de-teste-1", leitura: "inicial", entrada: { tipo: "texto", nome: "a.exe", texto: "x".repeat(30000) } }) });
    ok(grande.status === 400, "arquivo de texto acima do limite: 400", String(grande.status));

    // Com IA_MODO=ativa (modelo substituto): indicador ativo e respostas marcadas como feitas agora.
    const a = await abrir(browser, APP);
    ok(limpo(await a.p.locator(".selo-ia").innerText()) === "IA Ativa", "IA_MODO=ativa: indicador “IA Ativa”");
    await entrar(a.p);
    await proximo(a.p);
    await usarExemplo(a.p);
    r = await ultimaResposta(a.p);
    ok(r.includes("Resposta do modelo de IA, agora") && !r.includes("Resposta gravada"), "IA ativa: resposta marcada como lida agora pelo modelo");
    ok((await a.p.locator("details.outros-casos").count()) === 1 && !(await a.p.getByRole("button", { name: "Anexar evidência própria" }).isDisabled()), "IA ativa: evidência própria e outros casos disponíveis");
    // O serviço cai no meio da sessão: a interface passa a mostrar IA Inativa e não inventa resposta.
    const n0 = await respostas(a.p);
    await modo({ falha: 403 });
    await imagem("terca");
    await a.p.getByRole("button", { name: "Usar exemplo" }).click();
    await a.p.waitForSelector(".anexar .falha");
    await a.p.waitForFunction(() => /IA Inativa/.test(document.querySelector(".selo-ia")?.textContent ?? ""), null, { timeout: 15000 }).catch(() => {});
    ok(limpo(await a.p.locator(".selo-ia").innerText()) === "IA Inativa", "serviço indisponível: o indicador muda para “IA Inativa”");
    ok((await respostas(a.p)) === n0, "serviço indisponível: nenhuma resposta é fabricada");
    await modo({});
    // O serviço volta: uma chamada bem-sucedida devolve o estado para "IA Ativa".
    const volta = await fetch(`${APP}/api/evidencia`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "10.9.250.7" }, body: JSON.stringify({ sessao: "sessao-de-teste-2", leitura: "inicial", entrada: { tipo: "texto", nome: "a.txt", texto: "André, só reforçando: preciso da planilha até quinta, 27/Ago, às 12h." } }) });
    ok(volta.status === 200 && (await (await fetch(`${APP}/api/status`)).json()).ia === "ativa", "serviço de volta: o estado retorna para “IA Ativa”", String(volta.status));
    const pedidos = await pedidosAoModelo();
    ok(pedidos.every((t) => ["evidencia", "revisao", "registro", "status"].includes(t)), "o modelo só recebe os três tipos de pedido previstos, além da verificação de estado", pedidos.join(","));
    await a.p.context().close();
  },

  /* 13. Qualidade visual */
  async 13(browser) {
    for (const [largura, altura] of [
      [1366, 768],
      [1440, 900],
      [1920, 1080],
      [390, 844],
    ]) {
      const movel = largura < 500;
      const { p, erros } = await abrir(browser, APP_REAL, { largura, altura, movel });
      const tag = `${largura}x${altura}`;
      const conferir = async (nome) => {
        await p.waitForTimeout(150);
        const sobra = await transbordo(p);
        ok(sobra <= 0, `${tag} ${nome}: sem rolagem horizontal`, String(sobra));
        const cortes = await p.evaluate(() => [...document.querySelectorAll("#conteudo .cartao, #conteudo .membro, .topo *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== "hidden" && e.clientWidth > 0 && !e.closest(".logo-zivo")).map((e) => e.className || e.tagName).slice(0, 5));
        ok(cortes.length === 0, `${tag} ${nome}: nenhum texto cortado nos cartões e no topo`, cortes.join(", "));
        await foto(p, `t13-${tag}-${nome}`);
      };
      await conferir("abertura");
      if (!movel) {
        const h1 = await p.locator("h1").evaluate((e) => Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)));
        ok(h1 <= 3, `${tag} abertura: o título ocupa no máximo três linhas`, String(h1));
        const botao = await p.getByRole("button", { name: /Conhecer a Demo/ }).boundingBox();
        ok(largura < 1400 || botao.y + botao.height <= altura, `${tag} abertura: o botão “Conhecer a Demo” aparece sem rolar`, JSON.stringify(botao));
      }
      await entrar(p);
      await conferir("e1-joao-painel");
      if (!movel) {
        const topo = await p.locator(".topo").evaluate((e) => Math.round(e.getBoundingClientRect().height));
        ok(topo <= 90, `${tag}: o topo fica em uma linha`, String(topo));
      }
      const logo = await p.locator(".logo-zivo").boundingBox();
      ok(logo && logo.width >= 80 && logo.height >= 20 && logo.x >= 0 && logo.x + logo.width <= largura, `${tag}: a logo da Zivo está visível no topo`, JSON.stringify(logo));
      await proximo(p);
      await p.getByRole("button", { name: "Usar exemplo" }).click();
      await p.waitForSelector(".resposta-evidencia");
      await conferir("e2-joao-slack");
      await aba(p, "Painel");
      await conferir("e2-joao-painel");
      await proximo(p);
      await conferir("e3-maria-painel");
      await p.getByRole("button", { name: "Ver detalhes" }).click();
      await conferir("e3-maria-relatorio");
      await proximo(p);
      await conferir("e4-joao-slack");
      await abrirEditor(p);
      await conferir("e4-editor");
      await enviar(p);
      await conferir("e5-joao-painel");
      await aba(p, "Slack");
      await conferir("e5-joao-slack");
      await proximo(p);
      await conferir("e6-maria-painel");
      await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
      await conferir("e6-maria-decidido");
      await persona(p, "João");
      await aba(p, "Painel");
      await conferir("e6-joao-painel");
      await proximo(p);
      await conferir("e7-lideranca");
      if (!movel) {
        const topo = await p.locator(".topo").evaluate((e) => Math.round(e.getBoundingClientRect().height));
        ok(topo <= 90, `${tag}: com as três perspectivas, o topo continua em uma linha`, String(topo));
        const marca = await p.locator(".topo-marca strong").evaluate((e) => Math.round(e.getBoundingClientRect().height));
        ok(marca <= 30, `${tag}: “Z Software” não quebra de linha`, String(marca));
      }
      await p.getByRole("button", { name: "Sobre a demonstração" }).click();
      await p.waitForSelector("dialog[open]");
      await conferir("sobre");
      ok(erros.length === 0, `${tag}: sem erros de console`, erros.join(" | "));
      await p.context().close();
    }
  },
};

const pedidos = process.argv.slice(2);
const lista = pedidos.length ? pedidos : Object.keys(testes);
const browser = await chromium.launch();
for (const n of lista) {
  atual = `Teste ${n}`;
  console.log(`\n${atual}`);
  try {
    await testes[n](browser);
  } catch (e) {
    ok(false, "o teste terminou sem interrupção", e.message.split("\n")[0]);
  }
}
await browser.close();
await modo({});

console.log("\nResumo");
let falhas = 0;
let total = 0;
for (const n of lista) {
  const r = resultados.filter((x) => x.cenario === `Teste ${n}`);
  const f = r.filter((x) => !x.ok);
  falhas += f.length;
  total += r.length;
  console.log(`  Teste ${n}: ${r.length - f.length} de ${r.length} verificações passaram${f.length ? " · FALHAS: " + f.map((x) => x.nome).join("; ") : ""}`);
}
console.log(`  Total: ${total - falhas} de ${total}`);
process.exit(falhas ? 1 : 0);
