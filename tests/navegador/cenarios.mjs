// Roteiro de verificação do protótipo (V5), executado em um navegador de verdade (Chromium).
//
// Precisa de três processos locais (ver modelo-substituto.mjs):
//   APP_REAL (padrão http://localhost:3100): o app com a revisão ao vivo desligada (IA_MODO=inativa).
//   APP      (padrão http://localhost:3101): o app com IA_MODO=ativa apontando para o modelo substituto de teste.
//   MODELO   (padrão http://127.0.0.1:3199): o modelo substituto.
//
// O que este roteiro prova e o que não prova: ele exercita a interface, a rota do servidor, as
// regras em código e a conferência da resposta do modelo. As respostas "do modelo" vêm do
// substituto, inclusive respostas erradas de propósito. Ele NÃO mede a qualidade do modelo real:
// nenhuma chamada a um modelo de verdade é feita aqui.
//
// Uso: node tests/navegador/cenarios.mjs [número do cenário ...]
import { execSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { COMPLETO_REVISADO, CURTO, CURTO_REVISADO, EXPLICACAO_CURTO } from "./modelo-substituto.mjs";

// O Playwright vem do ambiente (instalação global), não das dependências do projeto.
const { chromium } = createRequire(join(execSync("npm root -g").toString().trim(), "/"))("playwright");

const APP = process.env.APP || "http://localhost:3101";
const APP_REAL = process.env.APP_REAL || "http://localhost:3100";
const MODELO = process.env.MODELO || "http://127.0.0.1:3199";
const SAIDA = process.env.SAIDA || "/tmp/qa-v4";
mkdirSync(SAIDA, { recursive: true });

/* ------------------------------ Textos do roteiro ------------------------------ */

const SUGESTAO =
  "Bruno, tudo bem?\n\nPrecisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta-feira para importar os dados. Caso a planilha chegue após esse prazo, precisaremos remarcar o teste previsto para segunda-feira, 21/Set.\n\nConsegue confirmar se conseguimos cumprir esse prazo?";
const PROPRIO =
  "Olá, Bruno. Para que a Engenharia consiga importar os fornecedores na sexta, a planilha tem de estar conosco na quinta, 17/Set, ao meio-dia. Um atraso nos obrigaria a remarcar o teste de segunda. Pode me confirmar?";
const SEM_RELACAO = "Bruno, bom dia! Vamos almoçar na semana que vem?";
const SEXTA = "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/Set, às 16h? Obrigado, João";

const EVENTOS = [
  ["Como é o dia a dia do João?", "Conheça seus projetos, suas responsabilidades e os indicadores que acompanham seu trabalho."],
  ["O teste do Cliente A atrasou dois dias. Essa é a história completa?", "O agente investiga o que aconteceu e busca informações adicionais antes de chegar a uma conclusão."],
  ["O que chegou à Maria?", "Veja como o agente identifica quais situações realmente precisam da atenção da gestora."],
  ["Como transformar feedback em ação?", "Uma situação semelhante acontece no Cliente B. O agente utiliza o aprendizado anterior para ajudar João a se antecipar ao problema."],
  ["Como avaliar um comportamento humano com IA?", "Durante um treinamento presencial, João identificou uma possível barreira à adoção e procurou o cliente antes da primeira medição."],
  ["O que aconteceu duas semanas depois?", "A segunda medição de adoção foi concluída. Veja como o agente acompanha os resultados e reconhece a iniciativa do João."],
  ["João está pronto para assumir mais responsabilidades?", "Com base nas evidências acumuladas, Maria decide quanta autonomia conceder ao João na próxima implantação."],
  ["O que a liderança consegue enxergar sem esperar o fim do semestre?", "O agente apresenta uma visão contínua do desempenho, dos riscos e das oportunidades de desenvolvimento na equipe da Maria."],
];

/** Como cada passo aparece ao visitante: sete eventos e o passo 5.1 entre o 5 e o 6. */
const NUMEROS = ["1", "2", "3", "4", "5", "5.1", "6", "7"];
const ULTIMO = NUMEROS.length - 1;

const PROPOSTA = [
  "Substituir o ciclo semestral de avaliação por um acompanhamento contínuo de desempenho, baseado em situações reais do trabalho.",
  "A IA identifica oportunidades de desenvolvimento, oferece orientações e acompanha sua aplicação. Além dos resultados quantitativos, considera o contexto e os comportamentos demonstrados pelos colaboradores.",
  "Os gestores concentram sua atenção nas decisões que exigem julgamento humano. Promoções e remuneração permanecem em processos formais, sustentados pelas evidências acumuladas ao longo do tempo.",
];
const RODAPE = "Protótipo com dados fictícios. As mensagens e os envios são simulados.";
const WHATSAPP = "André, tudo bem? Só reforçando que precisamos receber a planilha até quinta ao meio-dia. É importante pra gente não acabar atrasando as coisas por aqui. Consegue me confirmar se está tudo certo?";
const PERGUNTA_A = [
  "João, o teste do Cliente A aconteceu na quarta-feira, 02/Set, dois dias úteis depois do previsto.",
  "Conferi os dois e-mails enviados ao André. Você solicitou a planilha e reforçou o pedido, mas não encontrei nenhuma comunicação sobre as consequências de um eventual atraso no envio da planilha de fornecedores.",
  "Você chegou a avisá-lo por outro canal? Se sim, anexe o registro aqui.",
];
const EMAIL_A_2 = ["André, boa tarde!", "Você conseguiu avançar com o envio da planilha? Seguimos contando com o recebimento até amanhã, às 12h.", "Obrigado,", "João"];
/** O que saiu da história do Cliente A e não pode reaparecer em nenhuma tela. */
const OBSOLETOS_A = ["terceiro e-mail", "3º e-mail", "três e-mails", "3 e-mails", "14h05", "formato do arquivo", "conferir o formato", "comprometer o cronograma da implantação"];
const MSG_30_OUT = [
  "João, temos uma boa notícia! A adoção do Cliente B passou de 38% para 82%, superando a meta de 75%. Agora, 41 dos 50 usuários já realizaram um pedido pelo sistema.",
  "Quero destacar sua iniciativa de investigar a ausência de algumas equipes no treinamento, antes mesmo de receber os primeiros resultados. Isso permitiu que o Bruno identificasse e corrigisse rapidamente uma falha na comunicação interna.",
  "Parabéns pela proatividade! Vale levar essa prática para as próximas implantações.",
];
const RESPOSTA_A = [
  "João, você avisou o cliente antecipadamente sobre o risco de atraso. Entretanto, poderia ter sido mais específico sobre as consequências. O André sabia que um atraso poderia comprometer o cronograma, mas talvez não soubesse que perderíamos a janela de importação da Engenharia e precisaríamos remarcar o teste de segunda-feira.",
  "Dica: ao solicitar uma entrega, explique o prazo, o que depende dela e qual será o impacto de um eventual atraso. Formalize essas informações pelo e-mail do projeto.",
];
const MSG_16_OUT = [
  "João, na primeira medição do Cliente B, 19 dos 50 usuários fizeram um pedido pelo sistema. A adoção ficou em 38%, abaixo da meta de 75%.",
  "Antes mesmo dessa medição, você percebeu que algumas equipes não participaram do treinamento e procurou o Bruno por iniciativa própria. Ele confirmou que o convite não chegou a todos e já enviou o material a quem ficou de fora.",
  "Foi importante investigar essa ausência sem esperar pelo resultado. Vou acompanhar a próxima medição, em 30/Out, para ver como a adoção evolui.",
];
const EMAIL_JOAO_13 = [
  "Bruno, boa tarde!",
  "Percebi que algumas das equipes que a gente esperava no treinamento de hoje não estavam presentes. Você consegue confirmar se o convite chegou a todos os usuários do sistema?",
  "Se alguém ficou de fora, posso ajudar a organizar uma sessão de reforço.",
];
const EMAIL_BRUNO_14 = [
  "Oi, João!",
  "Fui conferir a lista de distribuição e vi que algumas equipes ficaram de fora do convite. Por isso, parte dos usuários nem ficou sabendo do treinamento.",
  "Já encaminhei o material para quem não recebeu o convite e pedi aos responsáveis de cada equipe que me avisem se alguém precisar de uma sessão de reforço.",
  "Obrigado por perceber isso!",
];
const NIVEIS = {
  junior: ["Júnior", "Manter o nível atual de acompanhamento. Maria planeja a implantação e combina as datas com o cliente. João executa e acompanha as etapas."],
  pleno: ["Pleno", "João planeja e conduz a implantação. Maria revisa o cronograma antes de João confirmar as datas com o cliente."],
  senior: ["Sênior", "João conduz a implantação com acompanhamento pontual da Maria."],
};
const REC_PLENO =
  "João atingiu as referências de Pleno nos dois indicadores e demonstrou iniciativa ao investigar a baixa participação no treinamento. Como ainda não conduziu o planejamento de uma implantação, recomendo que assuma essa responsabilidade com revisão prévia do cronograma pela Maria.";
const REC_PLENO_RESSALVA = "Nessa revisão, vale conferir como ele comunica ao cliente o que depende de cada prazo.";
const REC_JUNIOR =
  "João atingiu as referências de Pleno nos dois indicadores e demonstrou iniciativa ao investigar a baixa participação no treinamento. Mesmo assim, recomendo manter o nível atual de acompanhamento na próxima implantação: falta observar João antecipando a um cliente o prazo, o que depende dele e o impacto de um atraso.";
const PORQUE_PADRAO = [
  "João concluiu 12 das 13 etapas no prazo.",
  "No Cliente B, aplicou com apoio do People OS o que aprendeu no Cliente A.",
  "Por iniciativa própria, investigou a ausência de algumas equipes no treinamento.",
  "A adoção passou de 38% para 82%, acima da meta de 75%.",
];
const IMPACTO = [
  ["Gestores", "Menos tempo consolidando avaliações e mais tempo para orientar a equipe e decidir onde intervir."],
  ["Colaboradores", "Feedback enquanto a situação ainda é recente e apoio para aplicar o aprendizado na próxima oportunidade."],
  ["Liderança", "Visibilidade sobre riscos e oportunidades de desenvolvimento ao longo do ano, sem esperar o fim do semestre."],
];
const CARGO = "Analista Júnior de Implantação";

/** O que não pode aparecer em nenhuma tela. */
const PROIBIDOS = [
  ["Z Software", /\bZ Software\b/],
  ["agente Zivo", /agente Zivo/i],
  ["Sobre a demonstração", /Sobre a demonstração/i],
  ["IA Ativa/Inativa", /\bIA (ativa|inativa)\b/i],
  ["Registro anexado pelo João", /Registro anexado pelo João/i],
  ["Indicadores e comportamentos observados", /Indicadores e comportamentos observados/i],
  ["Referências internas por senioridade", /Referências internas por senioridade/i],
  ["usuários da demo", /usuários da demo/i],
  ["pedidos por e-mail (explicação antiga)", /pedidos? por e-mail|não sabiam que o sistema/i],
  ["44 pessoas (visão antiga)", /\b44 (pessoas|colaboradores)\b/],
  ["Ver dados de utilização", /Ver dados de utilização/i],
  ["travessão", /—/],
  ["undefined/NaN", /\bundefined\b|\bNaN\b|\[object Object\]/],
];

/* ------------------------------ Apoio ------------------------------ */

const resultados = [];
let atual = "";
function ok(cond, nome, extra = "") {
  resultados.push({ cenario: atual, nome, ok: !!cond, extra: cond ? "" : String(extra).slice(0, 500) });
  console.log(`  ${cond ? "OK   " : "FALHA"} ${nome}${!cond && extra !== "" ? " :: " + String(extra).slice(0, 400) : ""}`);
}
const tem = (texto, trecho, nome) => ok(texto.includes(trecho), nome ?? `mostra “${trecho.slice(0, 70)}”`, texto.replace(/\s+/g, " ").slice(0, 300));
const naoTem = (texto, trecho, nome) => ok(!texto.includes(trecho), nome ?? `não mostra “${trecho.slice(0, 70)}”`);
const semProibidos = (texto, onde) => {
  const achados = PROIBIDOS.filter(([, re]) => re.test(texto)).map(([nome]) => nome);
  ok(achados.length === 0, `${onde}: sem textos proibidos`, achados.join(", "));
};

const modo = (m = {}) => fetch(`${MODELO}/_modo`, { method: "POST", body: JSON.stringify(m) });
const pedidosAoModelo = async () => (await fetch(`${MODELO}/_pedidos`)).json();

let ipSeq = 10;
async function abrir(browser, base, { largura = 1366, altura = 768, movel = false, salvo } = {}) {
  const ctx = await browser.newContext({
    viewport: { width: largura, height: altura },
    deviceScaleFactor: 1,
    isMobile: movel,
    hasTouch: movel,
    // Cada cenário chega de um "endereço" diferente, para o limite de uso por rede não misturar cenários.
    extraHTTPHeaders: { "x-forwarded-for": `10.9.${ipSeq++ % 250}.7` },
  });
  if (salvo !== undefined) await ctx.addInitScript((v) => window.localStorage.getItem("z-performance-sessao") === null && window.localStorage.setItem("z-performance-sessao", v), salvo);
  const p = await ctx.newPage();
  p.erros = [];
  p.chamadas = [];
  p.on("pageerror", (e) => p.erros.push(String(e)));
  p.on("console", (m) => m.type() === "error" && !/Failed to load resource|net::ERR/.test(m.text()) && p.erros.push(m.text()));
  p.on("request", (r) => r.url().includes("/api/") && p.chamadas.push(r.url().replace(base, "")));
  await p.goto(base);
  await p.waitForSelector(".intro, .roteiro");
  return p;
}
const fechar = (p) => p.context().close();

const corpo = (p) => p.evaluate(() => document.body.innerText);
const principal = (p) => p.evaluate(() => document.querySelector("main")?.innerText ?? "");
const sessao = (p) => p.evaluate(() => JSON.parse(window.localStorage.getItem("z-performance-sessao")));
const persona = (p, nome) => p.locator(".perspectiva-opcao", { hasText: nome }).click();
const aba = (p, nome) => p.locator(".aba", { hasText: nome }).click();
const proximo = (p) => p.getByRole("button", { name: /Próximo evento/ }).click();
const anterior = (p) => p.getByRole("button", { name: /Evento anterior/ }).click();
const titulo = (p) => p.locator(".roteiro h1, .roteiro h2").first().innerText();
const escrever = (p, texto) => p.locator("#email-corpo").fill(texto);
const revisar = (p) => p.getByRole("button", { name: "Revisar com People OS" }).click();
const enviar = (p) => p.locator(".editor-form").getByRole("button", { name: "Enviar", exact: true }).click();
const painelRevisao = (p) => p.locator("section.revisao").innerText();
const enviado = (p) => p.waitForSelector(".enviado-corpo");

async function comecar(p) {
  await p.getByRole("button", { name: /Conhecer a Demo/ }).click();
  await p.waitForSelector(".roteiro");
}
async function enviarRegistro(p) {
  await p.getByRole("button", { name: "Anexar arquivo" }).click();
  await p.getByRole("button", { name: "Enviar", exact: true }).click();
  await p.waitForSelector(".captura-mensagem");
}
/** Da abertura até o Evento 4, com o editor aberto. */
async function ateOEditor(p) {
  await comecar(p);
  await proximo(p);
  await enviarRegistro(p);
  await proximo(p);
  await proximo(p);
  await p.getByRole("button", { name: "Abrir o e-mail sugerido" }).click();
  await p.waitForSelector("#email-corpo");
}
/** Do Evento 4 (e-mail já enviado) até o Evento 6, na tela da Maria, passando pelo 5 e pelo 5.1. */
async function ateADecisao(p) {
  await proximo(p);
  await proximo(p);
  await proximo(p);
  await p.waitForSelector("fieldset.escolhas, .decisao-registro");
}
const totais = (p) => p.locator("ul.categorias li").evaluateAll((lis) => lis.map((li) => Number(li.querySelector("strong, .categoria-numero, b")?.textContent ?? li.textContent.trim().match(/^\d+/)?.[0])));
/** Nenhuma rolagem horizontal e nenhum botão visível cortado pela borda da tela. */
async function cabeNaTela(p, onde) {
  const r = await p.evaluate(() => {
    const largura = document.documentElement.clientWidth;
    const cortados = [...document.querySelectorAll("button, a.botao, summary")]
      .filter((b) => b.offsetParent !== null && !b.closest("dialog:not([open])"))
      .map((b) => [b.innerText.trim().slice(0, 40), b.getBoundingClientRect()])
      .filter(([, c]) => c.width > 0 && (c.right > largura + 1 || c.left < -1))
      .map(([t]) => t);
    return { sobra: document.documentElement.scrollWidth - largura, cortados };
  });
  ok(r.sobra <= 1, `${onde}: sem rolagem horizontal`, `sobram ${r.sobra}px`);
  ok(r.cortados.length === 0, `${onde}: nenhum botão cortado`, r.cortados.join(" | "));
}

/* ------------------------------ Cenários ------------------------------ */

const CENARIOS = {
  /* 1. Abertura, nomes, títulos e navegação pelos sete eventos, com a revisão ao vivo desligada. */
  1: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    let t = await corpo(p);
    tem(t, "GC Software", "abertura: empresa é a GC Software");
    const iProposta = t.search(/NOSSA PROPOSTA/i);
    const iCenario = t.search(/CENÁRIO ATUAL/i);
    const iDemo = t.search(/\nDEMO\n/i);
    ok(iCenario >= 0 && iProposta > iCenario && iDemo > iProposta, "abertura: “Nossa proposta” fica entre o cenário atual e a demo", `${iCenario}/${iProposta}/${iDemo}`);
    for (const par of PROPOSTA) tem(t, par, `abertura: parágrafo da proposta “${par.slice(0, 40)}…”`);
    tem(t, RODAPE, "abertura: rodapé novo");
    semProibidos(t, "abertura");
    ok((await p.title()).includes("GC Software"), "título da aba cita a GC Software", await p.title());

    await comecar(p);
    for (let i = 0; i <= ULTIMO; i++) {
      const n = NUMEROS[i];
      if (i === 1) await enviarRegistro(p);
      if (i === 3) {
        await p.getByRole("button", { name: "Abrir o e-mail sugerido" }).click();
        await enviar(p);
        await enviado(p);
      }
      t = await corpo(p);
      tem(t, EVENTOS[i][0], `evento ${n}: título exato`);
      tem(t, EVENTOS[i][1], `evento ${n}: subtítulo exato`);
      ok((t.match(new RegExp(`Evento ${n.replace(".", "\\.")}/7(?![0-9.])`, "g")) ?? []).length === 1, `evento ${n}: “Evento ${n}/7” aparece uma vez`, t.match(/Evento [0-9.]+\/[0-9]+/g)?.join(","));
      ok((await p.locator(".trilho-item").count()) === NUMEROS.length && (await p.locator(".trilho-item[aria-current=step]").count()) === 1, `evento ${n}: trilho com um passo atual`);
      tem(t, RODAPE, `evento ${n}: rodapé`);
      // Todas as telas disponíveis neste evento.
      for (const quem of i === ULTIMO ? ["João", "Maria", "Liderança"] : ["João", "Maria"]) {
        await persona(p, quem);
        for (const tela of quem === "Liderança" ? ["Painel"] : ["Painel", "Slack"]) {
          await aba(p, tela);
          const tudo = await corpo(p);
          semProibidos(tudo, `evento ${n}, ${quem}, ${tela}`);
          const velhos = OBSOLETOS_A.filter((x) => tudo.includes(x));
          ok(velhos.length === 0, `evento ${n}, ${quem}, ${tela}: nada do terceiro e-mail nem da mensagem antiga`, velhos.join(", "));
        }
      }
      // Volta ao lugar do evento antes de avançar.
      if (i < ULTIMO) {
        await persona(p, "João");
        await proximo(p);
      }
    }
    ok(p.erros.length === 0, "nenhum erro no console durante o percurso", p.erros.join(" | "));
    ok(p.chamadas.length === 0, "percurso padrão (sugestão original) não faz nenhuma chamada de IA", p.chamadas.join(","));
    naoTem(await corpo(p), "Próximo evento", "evento 7: não há próximo evento");
    await fechar(p);
  },

  /* 2. Evento 1 em 1366x768: os dois indicadores visíveis sem rolar, cartões enxutos, sem senioridade para o João. */
  2: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await comecar(p);
    const t = await principal(p);
    tem(t, CARGO, "cargo do João");
    tem(t, "GC Software");
    tem(t, "4/7 etapas concluídas", "Cliente A: progresso 4/7");
    ok((await p.locator(".cartao-projeto", { hasText: "Cliente A" }).locator(".etapa").count()) === 7 && (await p.locator(".cartao-projeto", { hasText: "Cliente B" }).locator(".etapa").count()) === 6, "sete marcas de etapa no Cliente A e seis no Cliente B");
    tem(t, "4/4 etapas concluídas dentro do prazo", "Cliente A: pontualidade 4/4");
    tem(t, "Aguardando medição", "Adoção: aguardando medição");
    naoTem(t, "Pleno", "João não vê níveis de senioridade (Pleno)");
    naoTem(t, "Sênior", "João não vê níveis de senioridade (Sênior)");
    ok(!/\b(85|90|95|80)%/.test(t), "João não vê as referências por senioridade", t.match(/\b(85|90|95|80)%/)?.[0]);
    ok(!/logins?|acessos/i.test(t), "sem contagem de logins");
    const medidas = await p.evaluate(() => {
      const caixas = [...document.querySelectorAll(".indicador")].map((i) => i.getBoundingClientRect());
      const valores = [...document.querySelectorAll(".indicador-valor, .indicador-espera")].map((v) => v.getBoundingClientRect().bottom);
      return { n: caixas.length, valores, altura: window.innerHeight, abertos: document.querySelectorAll("details.proximos[open]").length, fechados: document.querySelectorAll("details.proximos").length };
    });
    ok(medidas.n === 2, "dois indicadores", medidas.n);
    ok(medidas.valores.length === 2 && medidas.valores.every((b) => b <= medidas.altura), "os dois resultados aparecem sem rolar em 1366x768", JSON.stringify(medidas));
    ok(medidas.fechados === 2 && medidas.abertos === 0, "“Próximos compromissos” começa recolhido nos dois clientes", JSON.stringify(medidas));
    await p.locator("details.proximos summary").first().click();
    ok((await p.locator("details.proximos[open]").count()) === 1, "“Próximos compromissos” abre ao clicar");
    await p.locator(".cartao-projeto", { hasText: "Cliente A" }).getByText("Ver cronograma").click();
    await p.waitForSelector("dialog.gaveta[open]");
    const g = await p.locator("dialog.gaveta[open]").innerText();
    naoTem(g, "02/Set", "cronograma em 21/Ago não mostra a data futura do teste remarcado");
    await p.keyboard.press("Escape");
    await persona(p, "Maria");
    const m = await principal(p);
    tem(m, "10 colaboradores", "Maria: equipe de 10");
    ok((await totais(p)).reduce((a, b) => a + b, 0) === 10, "Maria: os totais somam 10", (await totais(p)).join("+"));
    await cabeNaTela(p, "evento 1, Maria");
    await fechar(p);
  },

  /* 3. Evento 2: fluxo do WhatsApp todo roteirizado, pré-visualização antes e depois do envio, privacidade. */
  3: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await comecar(p);
    await proximo(p);
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), "não avança antes de enviar o arquivo");
    tem(await corpo(p), "Para avançar, anexe e envie o arquivo na conversa do João.");
    ok((await p.locator("input[type=file]").count()) === 0, "não há campo de upload de arquivo do visitante");

    const inicio = await p.locator(".slack-mensagens .msg").first().locator("p:not(.msg-cabeca)").allInnerTexts();
    ok(JSON.stringify(inicio) === JSON.stringify(PERGUNTA_A), "a mensagem inicial do People OS é o texto exato, em três parágrafos", inicio.join(" | "));
    ok((await p.locator(".slack-mensagens .msg").count()) === 1 && (await p.locator(".slack-mensagens .msg li").count()) === 0, "uma única mensagem, sem a lista dos e-mails");
    await p.getByRole("button", { name: "Ver os 2 e-mails" }).click();
    await p.waitForSelector("dialog.gaveta[open]");
    const g = p.locator("dialog.gaveta[open]");
    ok((await g.locator("article.email").count()) === 2, "exatamente dois e-mails do João para o André", await g.locator("article.email").count());
    const ge = await g.innerText();
    tem(ge, "2 e-mails do João para o André", "título da fonte: 2 e-mails");
    tem(ge, "E-mail 2 de 2", "numeração: 2 de 2");
    tem(ge, "segunda-feira, 24/Ago, às 09h10", "1º e-mail: data inalterada");
    tem(ge, "André, você consegue me enviar até quinta, 27/Ago, às 12h, a planilha dos fornecedores autorizados de vocês?", "1º e-mail: texto inalterado");
    tem(ge, "quarta-feira, 26/Ago, às 15h20", "2º e-mail: mesma data e hora");
    const segundo = await g.locator("article.email").nth(1).locator(".email-corpo").innerText();
    ok(JSON.stringify(segundo.split(/\n+/).map((x) => x.trim()).filter(Boolean)) === JSON.stringify(EMAIL_A_2), "2º e-mail: texto exato", segundo);
    for (const x of ["27/Ago, às 14h05", "E-mail 3", "ainda não recebemos", "formato", "remarcar o teste"]) naoTem(ge, x, `e-mails do Cliente A: sem “${x}”`);
    ok((await g.locator("textarea, input, [contenteditable=true]").count()) === 0, "os dois e-mails são só leitura");
    await p.keyboard.press("Escape");

    await p.getByRole("button", { name: "Anexar arquivo" }).click();
    tem(await principal(p), "O arquivo ainda não foi enviado. Clique na miniatura para ver a imagem.", "aviso de que o arquivo está anexado e ainda não foi enviado");
    ok((await p.locator(".captura-mensagem").count()) === 0, "anexar não envia a mensagem");
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), "anexado, mas ainda não enviado: continua sem avançar");

    // Pré-visualização antes do envio: abre, mostra a imagem e fecha de três maneiras, devolvendo foco e rolagem.
    const abrirPrevia = async (seletor) => {
      // Rola até a miniatura antes de medir, para o clique não mover a página.
      await p.locator(seletor).evaluate((b) => b.scrollIntoView({ block: "center" }));
      const antes = await p.evaluate(() => window.scrollY);
      await p.locator(seletor).click();
      await p.waitForSelector("dialog.visualizador[open]");
      return antes;
    };
    const conferirFechada = async (seletor, antes, como) => {
      ok((await p.locator("dialog.visualizador[open]").count()) === 0, `prévia fecha com ${como}`);
      ok(await p.locator(seletor).evaluate((b) => document.activeElement === b), `${como}: o foco volta para a miniatura`);
      ok(Math.abs((await p.evaluate(() => window.scrollY)) - antes) <= 2, `${como}: a rolagem da página não muda`, `${antes} -> ${await p.evaluate(() => window.scrollY)}`);
    };
    let antes = await abrirPrevia(".captura-campo");
    const previa = await p.evaluate(() => {
      const d = document.querySelector("dialog.visualizador[open]");
      const img = d.querySelector("img");
      const c = d.querySelector(".visualizador-dentro").getBoundingClientRect();
      return { largura: img.naturalWidth, alt: img.alt, centro: Math.abs(c.left + c.width / 2 - window.innerWidth / 2), fundo: getComputedStyle(d, "::backdrop").backdropFilter, modal: d.matches(":modal") };
    });
    ok(previa.largura === 1206, "a imagem da prévia carrega (1206px)", previa.largura);
    ok(previa.alt.includes(WHATSAPP), "a descrição da imagem traz o texto exato da mensagem", previa.alt);
    ok(previa.centro <= 2, "a prévia fica centralizada", previa.centro);
    ok(previa.modal && /blur/.test(previa.fundo), "o fundo fica escurecido e desfocado", previa.fundo);
    await p.getByRole("button", { name: "Fechar a imagem" }).click();
    await conferirFechada(".captura-campo", antes, "o X");
    antes = await abrirPrevia(".captura-campo");
    await p.keyboard.press("Escape");
    await conferirFechada(".captura-campo", antes, "Escape");
    antes = await abrirPrevia(".captura-campo");
    await p.mouse.click(8, 8);
    await conferirFechada(".captura-campo", antes, "clique fora");
    ok((await sessao(p)).registro === "anexado", "abrir e fechar a prévia não muda o estado (continua anexado)");

    await p.getByRole("button", { name: "Remover" }).click();
    ok(await p.getByRole("button", { name: "Anexar arquivo" }).isEnabled(), "remover volta ao estado inicial");
    await p.getByRole("button", { name: "Anexar arquivo" }).click();
    await p.getByRole("button", { name: "Enviar", exact: true }).click();
    await p.waitForSelector(".captura-mensagem");
    const t = await principal(p);
    for (const par of RESPOSTA_A) tem(t, par, `resposta do People OS: “${par.slice(0, 40)}…”`);
    const resposta = await p.locator(".slack-mensagens .msg").nth(2).locator("p:not(.msg-cabeca)").allInnerTexts();
    ok(JSON.stringify(resposta) === JSON.stringify(RESPOSTA_A), "a resposta depois do WhatsApp continua exatamente a mesma, em dois parágrafos", resposta.join(" | "));
    ok((await p.locator(".msg strong, .msg-corpo strong", { hasText: /^Dica:$/ }).count()) >= 1, "“Dica:” em negrito");
    ok((await p.getByRole("button", { name: "Anexar arquivo" }).count()) === 0, "depois do envio, o campo de anexo some");
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isEnabled(), "depois do envio, o próximo evento é liberado");

    antes = await abrirPrevia(".captura-mensagem");
    await p.keyboard.press("Escape");
    await conferirFechada(".captura-mensagem", antes, "Escape (depois do envio)");
    ok(p.chamadas.length === 0, "o Evento 2 não faz nenhuma chamada de IA", p.chamadas.join(","));

    // Privacidade: a Maria não vê a imagem nem o texto da conversa.
    for (const tela of ["Painel", "Slack"]) {
      await persona(p, "Maria");
      await aba(p, tela);
      const m = await corpo(p);
      naoTem(m, "Só reforçando", `Maria (${tela}, evento 2): não vê o texto do WhatsApp`);
      ok((await p.locator(".captura, dialog.visualizador").count()) === 0, `Maria (${tela}, evento 2): não vê a imagem`);
    }
    await persona(p, "João");
    await proximo(p);
    const m3 = await corpo(p);
    tem(m3, "Registro apresentado pelo colaborador", "evento 3: rótulo do registro para a Maria");
    naoTem(m3, "Só reforçando", "evento 3: Maria não vê o texto do WhatsApp");
    ok((await p.locator(".captura, img[src*='whatsapp']").count()) === 0, "evento 3: Maria não vê a imagem");
    ok(await p.locator(".registro-rotulo").first().evaluate((e) => !e.closest("button, a") && !e.querySelector("button, a") && e.tagName !== "BUTTON" && e.tagName !== "A"), "o rótulo do registro não é clicável");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
  },

  /* 4. Evento 3: visão da Maria, raciocínio uma vez, fila da Engenharia só aqui, referências por senioridade. */
  4: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await comecar(p);
    await proximo(p);
    await enviarRegistro(p);
    await proximo(p);
    let t = await principal(p);
    ok((await totais(p)).reduce((a, b) => a + b, 0) === 10, "totais da equipe somam 10", (await totais(p)).join("+"));
    ok((await p.locator("ul.categorias li").count()) === 4, "quatro categorias");
    await p.getByRole("button", { name: "Ver detalhes" }).click();
    await p.waitForSelector("section.recomendacao");
    t = await principal(p);
    ok((t.match(/Por quê/g) ?? []).length === 1, "“Por quê” aparece uma vez", (t.match(/Por quê/g) ?? []).length);
    tem(t, "Contexto fora do controle do João", "evento 3: contexto da fila da Engenharia");
    ok((await p.locator("section.recomendacao .fonte, section.recomendacao button.link, section.recomendacao .link").count()) > 0, "o raciocínio traz links de evidência");
    await p.locator("details.senioridade summary").click();
    t = await principal(p);
    tem(t, "Desempenho e referências por senioridade");
    for (const v of ["85%", "90%", "95%", "75%", "80%"]) tem(t, v, `referência ${v}`);
    tem(t, CARGO, "cargo atual do João nas referências");
    naoTem(t, "82%", "evento 3: nenhum resultado futuro de adoção");
    naoTem(t, "38%", "evento 3: nenhuma medição futura");
    await cabeNaTela(p, "evento 3, Maria com detalhes");
    // A fila da Engenharia não reaparece para o João nem nos eventos seguintes.
    await persona(p, "João");
    for (const tela of ["Painel", "Slack"]) {
      await aba(p, tela);
      naoTem(await corpo(p), "Contexto fora do controle do João", `João (${tela}) não vê o contexto da gestão`);
    }
    await fechar(p);
  },

  /* 5. Evento 4 com a revisão ao vivo desligada (como publicado): editar e enviar continuam funcionando. */
  5: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await ateOEditor(p);
    ok((await p.locator("#email-corpo").inputValue()) === SUGESTAO, "o editor abre com a sugestão exata");
    ok(await p.locator("#email-corpo").isEditable(), "o texto é editável de imediato, com a revisão desligada");
    ok((await p.getByRole("button", { name: /Editar/ }).count()) === 0, "não há botão “Editar”");
    naoTem(await corpo(p), "Bruno, tudo bem?\n\nPrecisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h.\n\nConsegue confirmar o envio?", "o exemplo curto não vem preenchido");

    // Envio em branco.
    for (const vazio of ["", "   \n \n  "]) {
      await escrever(p, vazio);
      await enviar(p);
      tem(await corpo(p), "Escreva a mensagem antes de enviar.", `envio ${vazio ? "só com espaços" : "vazio"} é barrado`);
      ok((await sessao(p)).rascunho.enviado === null, "nada foi enviado");
    }
    await revisar(p);
    tem(await corpo(p), "Escreva a mensagem antes de pedir a revisão.", "revisão de texto vazio é barrada");
    ok(p.chamadas.length === 0, "texto vazio não gera chamada", p.chamadas.join(","));

    await escrever(p, CURTO);
    await revisar(p);
    await p.waitForSelector(".falha");
    let r = await painelRevisao(p);
    tem(r, "A revisão ao vivo não está disponível", "falha declarada");
    tem(r, "Seu rascunho está preservado.");
    naoTem(r, "Sugestão de revisão", "nenhuma revisão é apresentada como se fosse ao vivo");
    naoTem(r, "já cumpre", "nenhuma aprovação inventada");
    ok((await p.getByRole("button", { name: "Tentar novamente" }).count()) === 0, "sem “Tentar novamente” quando o serviço está desligado");
    tem(r, "Sugestão original do People OS", "oferece a sugestão original, com rótulo");
    tem(r, "Não é uma revisão do seu rascunho.");
    ok((await p.locator("#email-corpo").inputValue()) === CURTO, "o rascunho continua no editor");
    ok(await p.locator("#email-corpo").isEditable(), "o editor continua editável depois da falha");

    // Envia o próprio rascunho: vale a verificação local, que não confirma na dúvida.
    await enviar(p);
    await enviado(p);
    ok((await p.locator(".enviado-corpo").innerText()) === CURTO, "a cópia enviada é exatamente o rascunho");
    const s = await sessao(p);
    ok(s.rascunho.enviado.corpo === CURTO && s.rascunho.enviado.avaliacao.fonte === "local", "o estado guarda o texto exato e marca a leitura como local", JSON.stringify(s.rascunho.enviado.avaliacao));
    let t = await principal(p);
    tem(t, "E-mail enviado. Sua mensagem informou o prazo. Não foi possível confirmar a dependência da Engenharia e o impacto de um atraso.", "feedback ao João: parcial, sem confirmar o que não está no texto");
    tem(t, "A revisão ao vivo do People OS não estava disponível.", "a leitura é identificada como verificação automática");
    naoTem(t, "com apoio do People OS", "não atribui apoio do People OS");
    await ateADecisao(p);
    t = await principal(p);
    tem(t, "No Cliente B, aplicou em parte o que aprendeu no Cliente A: o e-mail informou o prazo; não foi possível confirmar a dependência da Engenharia nem o impacto de um atraso.", "Maria: aplicação parcial, não confirmada");
    tem(t, REC_PLENO_RESSALVA, "recomendação Pleno com ressalva");
    ok(await p.locator("input[name=nivel-de-atuacao][value=pleno]").isChecked(), "Pleno vem selecionado como recomendado");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);

    // A sugestão original oferecida na falha: envia direto, sem tocar no rascunho antes.
    const q = await abrir(browser, APP_REAL);
    await ateOEditor(q);
    await escrever(q, SEM_RELACAO);
    await revisar(q);
    await q.waitForSelector(".falha");
    await q.getByRole("button", { name: "Enviar a sugestão original" }).click();
    await enviado(q);
    ok((await q.locator(".enviado-corpo").innerText()) === SUGESTAO, "“Enviar a sugestão original” envia a sugestão exata");
    ok((await sessao(q)).rascunho.enviado.origem === "sugestao", "procedência: sugestão do People OS");
    await fechar(q);
  },

  /* 6. Evento 4 com revisão ao vivo (modelo substituto): revisão aceita. */
  6: async (browser) => {
    await modo({ atraso: 700 });
    await pedidosAoModelo();
    const p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, CURTO);
    await revisar(p);
    await p.waitForSelector(".revisao .pendente");
    tem(await painelRevisao(p), "Revisando o rascunho.", "estado de carregamento visível");
    ok((await p.locator("#email-corpo").inputValue()) === CURTO && (await p.locator("#email-corpo").isEditable()), "o rascunho fica no editor, editável, durante a revisão");
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    const r = await painelRevisao(p);
    tem(r, "Por que sugeri essa alteração?");
    tem(r, EXPLICACAO_CURTO, "explicação do exemplo");
    const diff = await p.evaluate(() => {
      const d = document.querySelector(".diff");
      const semLeitor = (n) => [...n.childNodes].filter((c) => !(c.nodeType === 1 && c.classList.contains("so-leitor"))).map((c) => c.textContent).join("");
      const partes = [...d.children].map((c) => [c.tagName, semLeitor(c)]);
      return {
        antes: partes.filter(([t]) => t !== "INS").map(([, x]) => x).join(""),
        depois: partes.filter(([t]) => t !== "DEL").map(([, x]) => x).join(""),
        ins: d.querySelectorAll("ins").length,
        corIns: getComputedStyle(d.querySelector("ins")).backgroundColor,
        espacos: getComputedStyle(d).whiteSpace,
        filhosEstranhos: [...d.querySelectorAll("*")].filter((e) => !["INS", "DEL", "SPAN"].includes(e.tagName)).length,
      };
    });
    ok(diff.antes === CURTO, "comparação: texto igual + retirado recompõe o rascunho", diff.antes);
    ok(diff.depois === CURTO_REVISADO, "comparação: texto igual + incluído recompõe a revisão", diff.depois);
    ok(diff.ins > 0 && /pre/.test(diff.espacos), "inclusões marcadas e parágrafos preservados", JSON.stringify(diff));
    const [r1, g1, b1] = diff.corIns.match(/\d+/g).map(Number);
    ok(g1 > r1 && g1 > b1 && g1 > 200, "inclusões em verde claro", diff.corIns);
    ok(diff.filhosEstranhos === 0, "a comparação só tem texto e marcas da aplicação");
    const botoes = await p.locator("section.revisao button").allInnerTexts();
    ok(JSON.stringify(botoes) === JSON.stringify(["Enviar sugestão", "Enviar meu rascunho"]), "exatamente duas opções de envio", botoes.join(" | "));
    ok((await p.locator(".editor-form").getByRole("button", { name: "Enviar", exact: true }).count()) === 0, "sem um terceiro botão de envio");
    ok(await p.locator("#email-corpo").isEditable(), "a edição continua disponível com a revisão na tela");
    ok(await p.getByRole("button", { name: "Revisar com People OS" }).isDisabled(), "revisão válida para o rascunho atual: não pede outra");

    // Recarregar a página mantém a revisão do rascunho que não mudou, sem nova chamada.
    await p.reload();
    await p.getByRole("button", { name: /Continuar o e-mail|Abrir o e-mail/ }).click();
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    const pedidos = await pedidosAoModelo();
    ok(pedidos.length === 1 && pedidos[0].tipo === "revisao" && pedidos[0].texto === CURTO, "uma única chamada ao modelo, com o rascunho exato", JSON.stringify(pedidos).slice(0, 300));
    ok(pedidos[0].doPeopleOS && pedidos[0].temFatos, "instrução fixa do People OS com os fatos permitidos; o rascunho vai separado");

    await p.getByRole("button", { name: "Enviar sugestão" }).click();
    await enviado(p);
    ok((await p.locator(".enviado-corpo").innerText()) === CURTO_REVISADO, "“Enviar sugestão” envia o texto revisado limpo, sem marcação");
    const s = await sessao(p);
    ok(s.rascunho.enviado.corpo === CURTO_REVISADO && s.rascunho.enviado.origem === "revisao", "estado: texto revisado, procedência revisão", s.rascunho.enviado.origem);
    let t = await principal(p);
    tem(t, "E-mail enviado. Você enviou a versão revisada pelo People OS: o Bruno recebeu o prazo, a dependência da Engenharia e o impacto de um atraso antes do vencimento.", "feedback ao João: revisão aceita");
    tem(t, "o teste aconteceu hoje, na data combinada.", "resultado de 21/Set");
    await p.getByRole("button", { name: "Abrir o e-mail enviado" }).click();
    await p.waitForSelector("dialog.gaveta[open]");
    const g = await p.locator("dialog.gaveta[open]").innerText();
    tem(g, "Engenharia reservou a sexta para importar os dados", "a cópia somente leitura mostra o texto enviado");
    ok((await p.locator("dialog.gaveta[open] textarea").count()) === 0, "a cópia enviada é somente leitura");
    await p.keyboard.press("Escape");
    for (const tela of ["Painel", "Slack"]) {
      await persona(p, "Maria");
      await aba(p, tela);
      const m = await corpo(p);
      tem(m, "com apoio do People OS", `Maria (${tela}): aprendizado aplicado com apoio do People OS`);
      naoTem(m, "Consegue confirmar o envio?\n\nConsegue", `Maria (${tela}): sem histórico de rascunho`);
      ok(!/rascunho|revisão recusada|versão revisada/i.test(m), `Maria (${tela}): nenhuma menção a rascunho ou revisão`, m.match(/rascunho|revisão recusada|versão revisada/i)?.[0]);
    }
    await persona(p, "João");
    await ateADecisao(p);
    t = await principal(p);
    for (const frase of PORQUE_PADRAO) tem(t, frase, `Maria, evento 6: “${frase.slice(0, 50)}”`);
    tem(t, REC_PLENO, "recomendação padrão (Pleno)");
    naoTem(t, "domínio", "nenhuma alegação de domínio independente");
    ok((await pedidosAoModelo()).length === 0, "nenhuma chamada ao modelo depois do Evento 4");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
    await modo();
  },

  /* 7. Revisão recusada: “Enviar meu rascunho” envia exatamente o que o João escreveu. */
  7: async (browser) => {
    await modo();
    await pedidosAoModelo();
    const p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, CURTO);
    await revisar(p);
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    await p.getByRole("button", { name: "Enviar meu rascunho" }).click();
    await enviado(p);
    ok((await p.locator(".enviado-corpo").innerText()) === CURTO, "a cópia enviada é exatamente o rascunho, não a revisão");
    const s = await sessao(p);
    ok(s.rascunho.enviado.corpo === CURTO, "estado: corpo enviado igual ao rascunho");
    ok(s.rascunho.revisao === null && !JSON.stringify(s).includes("Engenharia reservou a sexta para importar"), "a revisão recusada não fica guardada como evidência");
    ok(s.rascunho.enviado.avaliacao.fonte === "people_os" && s.rascunho.enviado.avaliacao.dependencia === "ausente", "a leitura do rascunho é a feita na revisão", JSON.stringify(s.rascunho.enviado.avaliacao));
    const pedidos = await pedidosAoModelo();
    ok(pedidos.length === 1, "o envio reaproveita a leitura da revisão: uma chamada só", pedidos.length);
    let t = await principal(p);
    tem(t, "E-mail enviado. Sua mensagem informou o prazo. Faltou informar a dependência da Engenharia e o impacto de um atraso.", "feedback ao João: reconhece o prazo e aponta o que faltou");
    naoTem(t, "com apoio do People OS", "João: não credita apoio do People OS");
    await aba(p, "Painel");
    tem(await principal(p), "Na próxima solicitação, informe também a dependência da Engenharia e o impacto de um atraso.", "painel do João: dica coerente com o que faltou");
    for (const tela of ["Painel", "Slack"]) {
      await persona(p, "Maria");
      await aba(p, tela);
      const m = await corpo(p);
      tem(m, "o e-mail do João informou o prazo; não informou a dependência da Engenharia nem o impacto de um atraso", `Maria (${tela}, evento 4): parcial`);
      naoTem(m, "com apoio do People OS", `Maria (${tela}): sem crédito de apoio`);
      ok(!/rascunho|recus|versão revisada/i.test(m), `Maria (${tela}): não vê que houve revisão recusada`, m.match(/rascunho|recus\w*|versão revisada/i)?.[0]);
    }
    await persona(p, "João");
    await aba(p, "Slack");
    await proximo(p);
    // O Evento 5 continua sendo uma iniciativa separada, em qualquer caminho.
    t = await principal(p);
    for (const par of MSG_16_OUT) tem(t, par, `evento 5 inalterado: “${par.slice(0, 40)}…”`);
    await proximo(p);
    await proximo(p);
    await p.waitForSelector("fieldset.escolhas");
    t = await principal(p);
    tem(t, "No Cliente B, aplicou em parte o que aprendeu no Cliente A: o e-mail informou o prazo, mas não a dependência da Engenharia nem o impacto de um atraso.", "Maria, evento 6: aplicação parcial");
    tem(t, "Por iniciativa própria, investigou a ausência de algumas equipes no treinamento.", "a iniciativa do treinamento continua reconhecida");
    tem(t, "A adoção passou de 38% para 82%, acima da meta de 75%.", "números de adoção iguais em todos os caminhos");
    tem(t, REC_PLENO_RESSALVA, "recomendação Pleno com ressalva sobre a comunicação de dependências");
    ok(await p.locator("input[name=nivel-de-atuacao][value=pleno]").isChecked(), "Pleno recomendado");
    ok((await p.locator("input[name=nivel-de-atuacao]").count()) === 3, "a Maria tem as três opções");
    await proximo(p);
    t = await principal(p);
    naoTem(t, "antecipou o prazo, a dependência da Engenharia e o impacto de um atraso", "liderança: sem linha de progresso que o e-mail não sustenta");
    ok((await totais(p)).reduce((a, b) => a + b, 0) === 10, "liderança: totais somam 10");
    ok((await pedidosAoModelo()).length === 0, "nenhuma chamada ao modelo depois do Evento 4");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
  },

  /* 8. Rascunho próprio completo, sem relação e com datas erradas. */
  8: async (browser) => {
    await modo();
    await pedidosAoModelo();
    // (a) Completo e revisado: reconhecido sem reescrita.
    let p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, PROPRIO);
    await revisar(p);
    await p.locator("h3.pronto").waitFor();
    let r = await painelRevisao(p);
    tem(r, "O rascunho já cumpre os três critérios", "rascunho completo é reconhecido");
    ok((await p.locator(".diff").count()) === 0 && (await p.locator("section.revisao button").count()) === 0, "sem reescrita forçada nem duas versões iguais");
    await enviar(p);
    await enviado(p);
    ok((await p.locator(".enviado-corpo").innerText()) === PROPRIO, "texto próprio enviado como escrito");
    ok((await pedidosAoModelo()).length === 1, "enviar depois da revisão não chama o modelo de novo");
    let t = await principal(p);
    tem(t, "E-mail enviado. Sua mensagem informou ao Bruno o prazo, a dependência da Engenharia e o impacto de um atraso antes do vencimento.", "feedback: mensagem própria completa");
    naoTem(t, "People OS:", "sem atribuição ao People OS");
    await ateADecisao(p);
    t = await principal(p);
    tem(t, "No Cliente B, aplicou o que aprendeu no Cliente A.", "Maria: aplicação completa, texto do próprio João");
    naoTem(t, "aplicou com apoio do People OS", "Maria: texto próprio não é descrito como apoio do People OS");
    tem(t, REC_PLENO, "recomendação Pleno");
    await fechar(p);

    // (b) Completo, enviado direto: lido uma vez, dentro do Evento 4.
    p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, PROPRIO);
    await enviar(p);
    await enviado(p);
    let pedidos = await pedidosAoModelo();
    ok(pedidos.length === 1 && pedidos[0].tipo === "avaliacao" && pedidos[0].texto === PROPRIO, "envio direto: uma leitura do texto enviado, no Evento 4", JSON.stringify(pedidos).slice(0, 200));
    ok((await sessao(p)).rascunho.enviado.origem === "proprio", "procedência: texto próprio");
    await fechar(p);

    // (c) Sugestão levemente ajustada: procedência "editado".
    p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, SUGESTAO.replace("Bruno, tudo bem?", "Oi, Bruno!"));
    await enviar(p);
    await enviado(p);
    tem(await principal(p), "E-mail enviado. Você ajustou a sugestão do People OS e manteve os três pontos", "sugestão ajustada é distinguida de texto próprio");
    await ateADecisao(p);
    tem(await principal(p), "No Cliente B, aplicou o que aprendeu no Cliente A, a partir de uma sugestão do People OS que ele ajustou.", "Maria: sugestão ajustada");
    await fechar(p);
    await pedidosAoModelo();

    // (d) Mensagem sem relação: aplicação não demonstrada, recomendação conservadora.
    p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, SEM_RELACAO);
    await enviar(p);
    await enviado(p);
    t = await principal(p);
    tem(t, "E-mail enviado. A mensagem não informou o prazo, a dependência da Engenharia nem o impacto de um atraso.", "feedback: nada demonstrado");
    tem(t, "o teste aconteceu hoje, na data combinada.", "resultado do projeto preservado");
    await ateADecisao(p);
    t = await principal(p);
    tem(t, "a aplicação do que aprendeu no Cliente A não ficou demonstrada", "Maria: aplicação não demonstrada");
    tem(t, REC_JUNIOR, "recomendação conservadora (Júnior)");
    tem(t, "demonstrou iniciativa ao investigar a baixa participação no treinamento", "a iniciativa do treinamento continua reconhecida");
    tem(t, "Por iniciativa própria, investigou a ausência de algumas equipes no treinamento.", "a iniciativa também aparece entre os motivos");
    ok(await p.locator("input[name=nivel-de-atuacao][value=junior]").isChecked(), "Júnior vem selecionado");
    ok((await p.locator("input[name=nivel-de-atuacao]").count()) === 3, "a Maria continua com as três opções");
    ok(JSON.stringify(await totais(p)) === JSON.stringify([1, 1, 3, 5]), "equipe: João em acompanhamento (1/1/3/5)", (await totais(p)).join("/"));
    await fechar(p);

    // (e) Datas erradas: a revisão corrige; se o João enviar o rascunho, o prazo errado não demonstra o aprendizado.
    p = await abrir(browser, APP);
    await ateOEditor(p);
    await escrever(p, SEXTA);
    await revisar(p);
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    const del = await p.locator(".diff del").allInnerTexts();
    ok(del.join(" ").includes("16h"), "a comparação risca a data errada", del.join(" | "));
    const corDel = await p.locator(".diff del").first().evaluate((e) => [getComputedStyle(e).color, getComputedStyle(e).textDecorationLine]);
    const [rd, gd, bd] = corDel[0].match(/\d+/g).map(Number);
    ok(rd > gd + 60 && rd > bd + 60 && corDel[1].includes("line-through"), "texto retirado em vermelho e riscado", corDel.join(" "));
    ok((await p.locator(".diff").innerText()).includes("quinta, 17/Set, às 12h"), "a revisão traz o prazo do cronograma");
    await p.getByRole("button", { name: "Enviar meu rascunho" }).click();
    await enviado(p);
    tem(await principal(p), "E-mail enviado. O prazo informado na mensagem não confere com o cronograma", "feedback: prazo errado");
    await ateADecisao(p);
    t = await principal(p);
    tem(t, "o e-mail informou um prazo diferente do cronograma", "Maria: prazo diferente do cronograma");
    tem(t, REC_JUNIOR, "recomendação conservadora");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
  },

  /* 9. Confiabilidade da revisão: edição invalida, resposta atrasada, falhas, respostas inválidas, marcação. */
  9: async (browser) => {
    await modo();
    await pedidosAoModelo();
    const p = await abrir(browser, APP);
    await ateOEditor(p);

    // Editar invalida a revisão.
    await escrever(p, CURTO);
    await revisar(p);
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    await p.locator("#email-corpo").press("End");
    await escrever(p, CURTO + " Obrigado!");
    let r = await painelRevisao(p);
    naoTem(r, "Sugestão de revisão", "editar o rascunho descarta a revisão antiga");
    ok(await p.getByRole("button", { name: "Revisar com People OS" }).isEnabled(), "pode pedir nova revisão para o novo texto");
    ok((await p.locator(".editor-form").getByRole("button", { name: "Enviar", exact: true }).count()) === 1, "o envio do rascunho atual volta a ficar disponível");
    ok((await sessao(p)).rascunho.revisao === null, "a revisão antiga sai do estado");

    // Digitar não dispara revisão.
    await pedidosAoModelo();
    await p.locator("#email-corpo").pressSequentially(" Abraço, João", { delay: 15 });
    await p.waitForTimeout(600);
    ok((await pedidosAoModelo()).length === 0, "digitar não chama o modelo");

    // Resposta atrasada não sobrescreve uma edição mais nova.
    await modo({ atraso: 1500 });
    await escrever(p, CURTO);
    await revisar(p);
    await p.waitForSelector(".revisao .pendente");
    await escrever(p, SEM_RELACAO);
    await p.waitForTimeout(2300);
    r = await painelRevisao(p);
    naoTem(r, "Sugestão de revisão", "resposta atrasada é descartada");
    naoTem(r, "Revisando", "o carregamento não fica preso");
    ok((await p.locator("#email-corpo").inputValue()) === SEM_RELACAO, "o texto novo não é sobrescrito");
    ok((await sessao(p)).rascunho.revisao === null, "nenhuma revisão de outro texto fica no estado");
    await modo();

    // Falha do serviço: mensagem honesta, rascunho preservado, nova tentativa funciona.
    await modo({ falha: 500 });
    await escrever(p, CURTO);
    await revisar(p);
    await p.waitForSelector(".falha");
    r = await painelRevisao(p);
    tem(r, "A revisão ao vivo não está disponível");
    naoTem(r, "Sugestão de revisão", "falha não vira revisão");
    tem(r, "Sugestão original do People OS", "sugestão original oferecida com rótulo");
    ok((await p.locator("#email-corpo").inputValue()) === CURTO && (await p.locator("#email-corpo").isEditable()), "rascunho preservado e editável");
    await modo();
    await p.getByRole("button", { name: "Tentar novamente" }).click();
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    ok((await p.locator(".falha").count()) === 0, "“Tentar novamente” funciona quando o serviço volta");

    // Respostas inválidas do modelo: nenhuma chega à tela como revisão.
    for (const defeito of ["data", "igual", "cliente_a", "formato", "otimista"]) {
      await modo({ defeito });
      await escrever(p, CURTO + " ");
      await escrever(p, CURTO);
      await revisar(p);
      await p.waitForSelector(".falha");
      r = await painelRevisao(p);
      ok(r.includes("A revisão ao vivo não está disponível") && !r.includes("Sugestão de revisão") && !r.includes("já cumpre"), `resposta inválida (${defeito}) é tratada como falha`, r.slice(0, 200));
      ok((await sessao(p)).rascunho.revisao === null, `resposta inválida (${defeito}) não entra no estado`);
    }

    // Marcação no texto do modelo aparece como texto simples; explicação limitada a duas frases.
    await modo({ defeito: "marcacao" });
    await escrever(p, CURTO + " ");
    await escrever(p, CURTO);
    await revisar(p);
    await p.getByRole("heading", { name: "Sugestão de revisão" }).waitFor();
    const m = await p.evaluate(() => ({ no: !!document.querySelector("#injetado"), img: document.querySelectorAll(".diff img, .diff b").length, flag: window.__injetado ?? null, texto: document.querySelector(".diff").innerText }));
    ok(!m.no && m.img === 0 && m.flag === null, "marcação do modelo não é interpretada como HTML", JSON.stringify(m).slice(0, 200));
    ok(m.texto.includes('<b id="injetado">'), "a marcação aparece como texto");
    r = await painelRevisao(p);
    ok(r.includes("Segunda frase da explicação.") && !r.includes("Terceira frase"), "explicação com no máximo duas frases");
    await modo();

    // Marcação no rascunho do visitante também é só texto.
    await escrever(p, 'Bruno, <img src=x onerror="window.__visitante=1"> manda a planilha?');
    await enviar(p);
    await enviado(p);
    ok((await p.evaluate(() => window.__visitante ?? null)) === null && (await p.locator(".enviado-corpo img").count()) === 0, "HTML do visitante nunca é interpretado");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
  },

  /* 10. Tempo esgotado e sem conexão: editar e enviar continuam; a leitura do texto enviado é local. */
  10: async (browser) => {
    await modo();
    // Tempo esgotado: o servidor não responde; o relógio do navegador é adiantado.
    let p = await abrir(browser, APP);
    await ateOEditor(p);
    await p.clock.install();
    await p.route("**/api/revisao", () => {});
    await escrever(p, CURTO);
    await revisar(p);
    await p.waitForSelector(".revisao .pendente");
    await p.clock.fastForward(46_000);
    await p.waitForSelector(".falha");
    let r = await painelRevisao(p);
    tem(r, "A resposta demorou demais e a chamada foi interrompida.", "tempo esgotado na revisão");
    ok((await p.getByRole("button", { name: "Tentar novamente" }).count()) === 1, "oferece nova tentativa");
    ok((await p.locator("#email-corpo").inputValue()) === CURTO && (await p.locator("#email-corpo").isEditable()), "rascunho preservado e editável");
    await enviar(p);
    await p.waitForSelector(".revisao .pendente");
    await p.clock.fastForward(21_000);
    await enviado(p);
    let s = await sessao(p);
    ok(s.rascunho.enviado.corpo === CURTO && s.rascunho.enviado.avaliacao.fonte === "local", "envio com o serviço mudo: texto exato, leitura local", JSON.stringify(s.rascunho.enviado.avaliacao));
    tem(await principal(p), "Não foi possível confirmar a dependência da Engenharia e o impacto de um atraso.", "conclusão não confirmada, sem avaliação positiva inventada");
    await fechar(p);

    // Sem conexão.
    p = await abrir(browser, APP);
    await ateOEditor(p);
    await p.context().setOffline(true);
    await escrever(p, PROPRIO);
    await revisar(p);
    await p.waitForSelector(".falha");
    r = await painelRevisao(p);
    tem(r, "Não consegui falar com o servidor. Confira a conexão.", "sem conexão: falha declarada");
    naoTem(r, "já cumpre", "sem aprovação inventada");
    await enviar(p);
    await enviado(p);
    s = await sessao(p);
    ok(s.rascunho.enviado.corpo === PROPRIO && s.rascunho.enviado.avaliacao.fonte === "local", "envio sem conexão funciona, com leitura local");
    ok(s.rascunho.enviado.avaliacao.prazo === "presente" && s.rascunho.enviado.avaliacao.dependencia === "presente" && s.rascunho.enviado.avaliacao.consequencia === "presente", "a verificação local reconhece o texto completo escrito com clareza", JSON.stringify(s.rascunho.enviado.avaliacao));
    tem(await principal(p), "A revisão ao vivo do People OS não estava disponível.", "leitura identificada como verificação automática");
    await p.context().setOffline(false);
    await fechar(p);
  },

  /* 11. Evento 5: abre no Slack do João, texto exato, uma única ação, a troca de e-mails na mesma conversa. */
  11: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await ateOEditor(p);
    await enviar(p);
    await enviado(p);
    await proximo(p);
    ok((await p.locator(".aba[aria-current=page]").innerText()).trim() === "Slack", "abre na conversa do Slack");
    ok(/João/.test(await p.locator(".perspectiva-opcao[aria-pressed=true]").innerText()), "abre como João");
    let t = await principal(p);
    for (const par of MSG_16_OUT) tem(t, par, `mensagem de 16/Out: “${par.slice(0, 40)}…”`);
    const acoes = await p.locator(".slack-mensagens button, .slack-mensagens a").allInnerTexts();
    ok(JSON.stringify(acoes.map((a) => a.trim())) === JSON.stringify(["Ver o e-mail e a resposta do Bruno"]), "única ação na conversa: ver o e-mail e a resposta do Bruno", acoes.join(" | "));
    naoTem(t, "82%", "evento 5: a segunda medição ainda não aparece");
    await p.getByRole("button", { name: "Ver o e-mail e a resposta do Bruno" }).click();
    await p.waitForSelector("dialog.gaveta[open]");
    const g = await p.locator("dialog.gaveta[open]").innerText();
    for (const par of [...EMAIL_JOAO_13, ...EMAIL_BRUNO_14]) tem(g, par, `e-mails do treinamento: “${par.slice(0, 40)}…”`);
    tem(g, "Treinamento de hoje | Participação das equipes", "assunto");
    tem(g, "Re: Treinamento de hoje | Participação das equipes", "assunto da resposta");
    tem(g, "terça-feira, 13/Out, às 16h42", "data do e-mail do João");
    tem(g, "quarta-feira, 14/Out, às 09h12", "data da resposta do Bruno");
    ok(g.indexOf("Bruno, boa tarde!") < g.indexOf("Oi, João!"), "a resposta vem depois, na mesma conversa");
    naoTem(g, "planilha de fornecedores", "a troca do treinamento é uma evidência separada do e-mail da planilha");
    await p.keyboard.press("Escape");
    await aba(p, "Painel");
    t = await principal(p);
    tem(t, "38%", "painel do João: primeira medição");
    tem(t, "19/50", "painel do João: 19 de 50");
    naoTem(t, "82%", "painel do João: sem a segunda medição");
    ok(!/logins?/i.test(t), "sem contagem de logins");
    await persona(p, "Maria");
    t = await principal(p);
    tem(t, "João já havia investigado, por iniciativa própria, a ausência de equipes no treinamento.", "Maria: iniciativa reconhecida mesmo com resultado fraco");
    naoTem(t, "82%", "Maria: sem a segunda medição");
    await cabeNaTela(p, "evento 5, Maria");
    ok((await p.locator("fieldset.escolhas, .decisao-registro").count()) === 0, "evento 5: nenhuma decisão para a Maria");

    // Evento 5.1: duas semanas depois, a segunda medição e o reconhecimento da iniciativa.
    await persona(p, "João");
    await aba(p, "Slack");
    await proximo(p);
    t = await corpo(p);
    tem(t, "O que aconteceu duas semanas depois?", "5.1: título");
    tem(t, "Evento 5.1/7", "5.1: aparece como Evento 5.1, de sete");
    tem(t, "Semana 12 · Sexta-feira, 30/Out", "5.1: data de 30/Out");
    ok((await p.locator(".aba[aria-current=page]").innerText()).trim() === "Slack" && /João/.test(await p.locator(".perspectiva-opcao[aria-pressed=true]").innerText()), "5.1: abre direto no Slack do João");
    const msgs51 = await p.locator(".slack-mensagens .msg").count();
    ok(msgs51 === 1, "5.1: uma única mensagem na conversa", msgs51);
    const pars = await p.locator(".slack-mensagens .msg p:not(.msg-cabeca)").allInnerTexts();
    ok(JSON.stringify(pars) === JSON.stringify(MSG_30_OUT), "5.1: mensagem do People OS com o texto exato, em três parágrafos", pars.join(" | "));
    const acoes51 = (await p.locator(".slack-mensagens button, .slack-mensagens a").allInnerTexts()).map((a) => a.trim());
    ok(JSON.stringify(acoes51) === JSON.stringify(["Ver as duas medições"]), "5.1: o botão “Ver as duas medições” continua lá", acoes51.join(" | "));
    await p.getByRole("button", { name: "Ver as duas medições" }).click();
    await p.waitForSelector("dialog.gaveta[open]");
    const gm = await p.locator("dialog.gaveta[open]").innerText();
    ok(gm.includes("1ª medição") && gm.includes("2ª medição") && gm.includes("38%") && gm.includes("82%") && /\b19\b/.test(gm) && /\b41\b/.test(gm), "5.1: as duas medições (19/50 e 41/50)", gm.replace(/\s+/g, " ").slice(0, 300));
    await p.keyboard.press("Escape");
    t = await principal(p);
    naoTem(t, "A Maria definiu", "5.1: nenhuma decisão na conversa do João");
    await aba(p, "Painel");
    t = await principal(p);
    tem(t, "41/50", "5.1, painel do João: segunda medição");
    tem(t, "12/13 etapas concluídas dentro do prazo", "5.1, painel do João: 12/13 etapas");
    ok(/92%/.test(t) && /82%/.test(t), "5.1, painel do João: 92% e 82%");
    naoTem(t, "A Maria ainda vai definir", "5.1, painel do João: nada sobre a decisão da Maria");
    for (const tela of ["Painel", "Slack"]) {
      await persona(p, "Maria");
      await aba(p, tela);
      const m = await principal(p);
      ok(!/Recomendo|recomendo que|Decisão pendente|Nível de atuação/.test(m), `5.1, Maria (${tela}): a recomendação ainda não foi apresentada`, m.match(/Recomendo|recomendo que|Decisão pendente|Nível de atuação/)?.[0]);
      ok((await p.locator("fieldset.escolhas, .decisao-registro").count()) === 0, `5.1, Maria (${tela}): sem a interface de decisão`);
    }
    await aba(p, "Painel");
    ok(JSON.stringify(await totais(p)) === JSON.stringify([1, 1, 3, 5]), "5.1, Maria: João segue em acompanhamento (1/1/3/5)", (await totais(p)).join("/"));
    await p.getByRole("button", { name: "Ver detalhes" }).click();
    await p.waitForSelector("section.recomendacao");
    t = await principal(p);
    tem(t, "Na segunda medição, 41 dos 50 usuários habilitados fizeram um pedido pelo sistema (82%), acima da meta de 75% acordada com o Cliente B. Na primeira, foram 19 (38%).", "5.1, Maria: resultado da segunda medição");
    tem(t, "Os dados não provam que a melhora veio só dessa iniciativa.", "5.1, Maria: a melhora não é atribuída só à iniciativa do João");
    ok((await p.locator("fieldset.escolhas").count()) === 0, "5.1, Maria com detalhes: sem opções de decisão");
    await cabeNaTela(p, "evento 5.1, Maria com detalhes");
    await p.getByRole("button", { name: "Fechar detalhes" }).click();

    // Evento 6: a recomendação aparece pela primeira vez; a mensagem de 30/Out não se repete.
    await persona(p, "João");
    await proximo(p);
    await p.waitForSelector("fieldset.escolhas");
    t = await corpo(p);
    tem(t, "Evento 6/7", "depois do 5.1 vem o Evento 6, sem renumerar");
    tem(t, "João está pronto para assumir mais responsabilidades?", "Evento 6: título");
    tem(t, REC_PLENO, "Evento 6: a recomendação aparece pela primeira vez");
    await persona(p, "João");
    await aba(p, "Slack");
    t = await principal(p);
    ok((t.match(/João, temos uma boa notícia!/g) ?? []).length === 1 && (await p.locator(".slack-mensagens .msg").count()) === 1, "Evento 6: a mensagem da segunda medição aparece uma vez só no Slack do João");
    await persona(p, "Maria");
    await persona(p, "João");
    ok(((await principal(p)).match(/João, temos uma boa notícia!/g) ?? []).length === 1, "trocar de persona não duplica a mensagem");

    // De volta: 6 -> 5.1 -> 5, e de novo para a frente.
    await anterior(p);
    t = await corpo(p);
    tem(t, "Evento 5.1/7", "voltar do Evento 6 leva ao 5.1");
    ok((await p.locator(".slack-mensagens .msg").count()) === 1 && ((await principal(p)).match(/João, temos uma boa notícia!/g) ?? []).length === 1, "5.1 revisitado: a mesma mensagem, uma vez");
    ok((await sessao(p)).passo === 5, "5.1 é o passo salvo");
    await p.reload();
    await p.waitForSelector(".roteiro");
    tem(await corpo(p), "Evento 5.1/7", "recarregar mantém o Evento 5.1");
    await anterior(p);
    t = await corpo(p);
    tem(t, "Evento 5/7", "voltar do 5.1 leva ao Evento 5");
    tem(t, "Sexta-feira, 16/Out", "Evento 5: data de 16/Out");
    naoTem(t, "82%", "Evento 5 revisitado: a segunda medição some");
    naoTem(t, "boa notícia", "Evento 5 revisitado: sem a mensagem de 30/Out");
    await aba(p, "Painel");
    naoTem(await principal(p), "41/50", "Evento 5 revisitado, painel do João: só a primeira medição");
    await persona(p, "Maria");
    naoTem(await principal(p), "82%", "Evento 5 revisitado, Maria: só a primeira medição");
    await persona(p, "João");
    await proximo(p);
    await proximo(p);
    await proximo(p);
    tem(await corpo(p), "Evento 7/7", "5 -> 5.1 -> 6 -> 7: a sequência termina no Evento 7");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    ok(p.chamadas.length === 0, "nenhuma chamada de IA nos Eventos 5, 5.1, 6 e 7", p.chamadas.join(","));
    await fechar(p);
  },

  /* 12. Evento 6: as três decisões e a troca de decisão, com tudo sincronizado. */
  12: async (browser) => {
    // Prepara uma vez o caminho padrão até o Evento 6 e reaproveita o estado salvo.
    const base = await abrir(browser, APP_REAL);
    await ateOEditor(base);
    await enviar(base);
    await enviado(base);
    await ateADecisao(base);
    const salvo = JSON.stringify(await sessao(base));
    let t = await principal(base);
    for (const frase of PORQUE_PADRAO) tem(t, frase, `caminho padrão: “${frase.slice(0, 50)}”`);
    tem(t, REC_PLENO, "caminho padrão: recomendação");
    ok(!/alcança a referência de Sênior|pontualidade de \d+%/.test(t), "sem a explicação antiga de que a pontualidade alcança a referência de Sênior");
    tem(t, "Nível de atuação na próxima implantação", "título da decisão");
    const opcoes = await base.locator("fieldset.escolhas label.escolha").allInnerTexts();
    ok(opcoes.length === 3, "exatamente três opções", opcoes.length);
    Object.values(NIVEIS).forEach(([rotulo, descricao], i) => ok(opcoes[i]?.includes(rotulo) && opcoes[i]?.includes(descricao), `opção ${rotulo}: texto exato`, opcoes[i]));
    const rec = opcoes.map((o) => /recomendado/i.test(o));
    ok(!rec[0] && rec[1] && !rec[2], "só Pleno traz “Recomendado”", opcoes.join(" | "));
    ok(JSON.stringify(await totais(base)) === JSON.stringify([2, 1, 2, 5]), "antes da decisão: 2/1/2/5", (await totais(base)).join("/"));
    tem(t, "Duas ampliações aguardando decisão.", "antes da decisão: duas pendentes");
    tem(t, "82%", "evento 6: segunda medição disponível");
    await base.locator("details.senioridade summary").click();
    t = await principal(base);
    tem(t, "12/13 etapas no prazo (92%)", "resultado final de prazos: 12/13, 92%");
    const alcanca = await base.locator("details.senioridade .referencia-resultado").allInnerTexts();
    ok(alcanca.length === 2 && alcanca.every((x) => /Alcança a referência de Pleno/i.test(x)), "os dois indicadores alcançam a referência de Pleno", alcanca.join(" || ").replace(/\s+/g, " "));
    const linhasSenior = await base.locator("details.senioridade table.escada tbody tr", { hasText: "Sênior" }).allInnerTexts();
    ok(linhasSenior.length === 2 && linhasSenior.every((x) => /Não alcançada/.test(x)), "a referência de Sênior não é alcançada em nenhum dos dois", linhasSenior.join(" || ").replace(/\s+/g, " "));
    for (const v of ["85%", "90%", "95%", "75%", "80%"]) tem(t, v, `referência ${v} inalterada`);
    tem(t, "41/50 usuários com pedido real (82%)", "resultado final de adoção");
    await cabeNaTela(base, "evento 6, Maria");
    await fechar(base);

    const ESPERADO = {
      junior: { totais: [1, 1, 3, 5], selo: "Em acompanhamento", acompanha: "Planejar a próxima implantação e combinar as datas com o cliente, como hoje.", joao: "A Maria definiu o seu nível de atuação na próxima implantação: Júnior, o nível atual. A Maria planeja a implantação e combina as datas com o cliente.", prontos: "Uma ampliação aguardando decisão." },
      pleno: { totais: [2, 1, 2, 5], selo: "Ampliação aprovada", acompanha: "Revisar o cronograma com o João antes de ele confirmar as datas com o cliente.", joao: "A Maria definiu o seu nível de atuação na próxima implantação: Pleno. Você planeja e conduz a implantação. Antes de você confirmar as datas com o cliente, a Maria revisa o cronograma com você.", prontos: "Uma ampliação aprovada e outra aguardando decisão." },
      senior: { totais: [2, 1, 2, 5], selo: "Ampliação aprovada", acompanha: "Acompanhar pontualmente a implantação conduzida pelo João.", joao: "A Maria definiu o seu nível de atuação na próxima implantação: Sênior. Você conduz a implantação, do planejamento ao início do uso, com acompanhamento pontual da Maria.", prontos: "Uma ampliação aprovada e outra aguardando decisão." },
    };
    const conferir = async (p, nivel, onde) => {
      const e = ESPERADO[nivel];
      const rotulo = NIVEIS[nivel][0];
      await persona(p, "Maria");
      await aba(p, "Painel");
      let t = await principal(p);
      tem(t, `Decisão registrada. Nível de atuação na próxima implantação: ${rotulo}.`, `${onde}: decisão registrada (${rotulo})`);
      tem(t, e.acompanha, `${onde}: acompanhamento da Maria`);
      tem(t, e.selo, `${onde}: situação do João na equipe`);
      tem(t, `O cargo do João continua sendo ${CARGO}.`, `${onde}: o cargo não muda`);
      ok(JSON.stringify(await totais(p)) === JSON.stringify(e.totais), `${onde}: totais ${e.totais.join("/")}`, (await totais(p)).join("/"));
      tem(t, e.prontos, `${onde}: rótulo de aprovadas e pendentes`);
      ok((t.match(/Decisão registrada/g) ?? []).length === 1, `${onde}: uma única decisão na tela`);
      naoTem(t, "Decisão pendente", `${onde}: nada pendente para o João`);
      await aba(p, "Slack");
      tem(await principal(p), `João: Nível de atuação na próxima implantação: ${rotulo}. ${e.acompanha}`, `${onde}: Slack da Maria sincronizado`);
      await persona(p, "João");
      t = await principal(p);
      tem(t, e.joao, `${onde}: mensagem ao João`);
      tem(t, `Seu cargo continua sendo ${CARGO}.`, `${onde}: João informado de que o cargo não muda`);
      ok((t.match(/A Maria definiu o seu nível de atuação/g) ?? []).length === 1, `${onde}: uma única mensagem de decisão para o João`);
      await aba(p, "Painel");
      t = await principal(p);
      tem(t, CARGO, `${onde}: painel do João mantém o cargo`);
      tem(t, rotulo === "Júnior" ? "como hoje" : rotulo === "Pleno" ? "a Maria revisa o cronograma com você" : "acompanhamento pontual da Maria", `${onde}: painel do João mostra o efeito da decisão`);
      await persona(p, "Maria");
      await aba(p, "Painel");
      await proximo(p);
      t = await principal(p);
      ok(JSON.stringify(await totais(p)) === JSON.stringify(e.totais), `${onde}: liderança vê os mesmos totais`, (await totais(p)).join("/"));
      tem(t, e.prontos, `${onde}: liderança vê o mesmo rótulo de aprovações`);
      tem(t, "10 pessoas", `${onde}: liderança vê só a equipe da Maria`);
      for (const [quem, frase] of IMPACTO) ok(t.includes(quem) && t.includes(frase), `${onde}: impacto esperado (${quem})`);
      await anterior(p);
    };

    for (const nivel of ["junior", "pleno", "senior"]) {
      const p = await abrir(browser, APP_REAL, { salvo });
      await p.waitForSelector("fieldset.escolhas");
      await p.locator(`input[name=nivel-de-atuacao][value=${nivel}]`).check();
      await p.getByRole("button", { name: "Registrar decisão" }).click();
      await p.waitForSelector(".decisao-registro");
      await conferir(p, nivel, `decisão ${nivel}`);
      if (nivel === "pleno") {
        // A revisão do cronograma vem antes da confirmação com o cliente.
        const t = await principal(p);
        ok(/revis\w+ o cronograma[^.]*antes de [^.]*confirmar as datas com o cliente/i.test(t), "Pleno: revisão antes de confirmar as datas com o cliente");
        ok(!/depois de confirmar|após confirmar/i.test(t), "Pleno: nenhuma menção a revisar depois da confirmação");
        // Recarregar mantém a decisão.
        await p.reload();
        await p.waitForSelector(".decisao-registro");
        ok((await sessao(p)).decisao.escolha === "pleno", "a decisão sobrevive a recarregar a página");
        // Trocar a decisão: Pleno -> Sênior -> Júnior, sem duplicar nada.
        for (const novo of ["senior", "junior"]) {
          await p.getByRole("button", { name: "Alterar decisão" }).click();
          ok((await p.locator("input[name=nivel-de-atuacao]").count()) === 3, `alterar: as três opções continuam disponíveis (${novo})`);
          await p.locator(`input[name=nivel-de-atuacao][value=${novo}]`).check();
          await p.getByRole("button", { name: "Registrar nova decisão" }).click();
          await p.waitForSelector(".decisao-registro");
          await conferir(p, novo, `decisão alterada para ${novo}`);
        }
        // Cancelar a alteração não muda nada.
        await p.getByRole("button", { name: "Alterar decisão" }).click();
        await p.locator("input[name=nivel-de-atuacao][value=pleno]").check();
        await p.getByRole("button", { name: "Cancelar" }).click();
        ok((await sessao(p)).decisao.escolha === "junior", "cancelar a alteração mantém a decisão anterior");
      }
      ok(p.erros.length === 0, `decisão ${nivel}: nenhum erro no console`, p.erros.join(" | "));
      await fechar(p);
    }
  },

  /* 13. Refazer o e-mail invalida o que dependia dele. */
  13: async (browser) => {
    await modo();
    const p = await abrir(browser, APP);
    await ateOEditor(p);
    await enviar(p);
    await enviado(p);
    await ateADecisao(p);
    await p.getByRole("button", { name: "Registrar decisão" }).click();
    await p.waitForSelector(".decisao-registro");
    await anterior(p);
    await anterior(p);
    await anterior(p);
    ok((await titulo(p)).includes("Como transformar feedback em ação?"), "voltou ao Evento 4");
    await persona(p, "João");
    await aba(p, "Slack");
    let t = await principal(p);
    naoTem(t, "82%", "de volta ao Evento 4: nada de 30/Out aparece");
    naoTem(t, "A Maria definiu", "de volta ao Evento 4: a decisão futura não aparece");
    await p.getByRole("button", { name: /Refazer o e-mail/ }).click();
    let s = await sessao(p);
    ok(s.rascunho.enviado === null && s.decisao === null, "refazer apaga o envio e a decisão que dependia dele", JSON.stringify({ enviado: s.rascunho.enviado, decisao: s.decisao }));
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), "sem e-mail enviado, o Evento 4 volta a pedir o envio");
    // Refazer já abre o editor, de volta à sugestão original.
    await p.waitForSelector("#email-corpo");
    ok((await p.locator("#email-corpo").inputValue()) === SUGESTAO, "o editor volta à sugestão original");
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), "com o editor reaberto, o avanço continua bloqueado");
    await escrever(p, SEM_RELACAO);
    await enviar(p);
    await enviado(p);
    await ateADecisao(p);
    t = await principal(p);
    ok((await p.locator(".decisao-registro").count()) === 0, "a decisão antiga não reaparece");
    tem(t, REC_JUNIOR, "a recomendação segue o novo e-mail");
    naoTem(t, "aplicou com apoio do People OS", "a conclusão do e-mail antigo não reaparece");
    tem(t, "Decisão pendente", "a decisão volta a ficar pendente");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);
  },

  /* 14. Navegação, personas, recarregar, reiniciar e dados salvos de versões antigas. */
  14: async (browser) => {
    const p = await abrir(browser, APP_REAL);
    await ateOEditor(p);
    await escrever(p, CURTO);
    await p.reload();
    await p.waitForSelector(".roteiro");
    ok((await titulo(p)).includes("Como transformar feedback em ação?"), "recarregar mantém o evento");
    await p.getByRole("button", { name: /Continuar o e-mail|Abrir o e-mail/ }).click();
    ok((await p.locator("#email-corpo").inputValue()) === CURTO, "recarregar preserva o rascunho");
    await enviar(p);
    await enviado(p);
    // Voltar não apaga nada e não revela o futuro.
    await anterior(p);
    await anterior(p);
    ok((await titulo(p)).includes("O teste do Cliente A atrasou dois dias"), "voltar dois eventos");
    let t = await corpo(p);
    naoTem(t, "E-mail enviado ao Bruno", "evento 2 revisitado: o e-mail ao Bruno ainda não existe");
    ok((await p.locator(".captura-mensagem").count()) === 1, "evento 2 revisitado: o registro enviado continua lá");
    ok((await p.getByRole("button", { name: "Anexar arquivo" }).count()) === 0, "evento 2 revisitado: não pede o arquivo de novo");
    await anterior(p);
    t = await principal(p);
    tem(t, "4/7 etapas concluídas", "evento 1 revisitado: números de 21/Ago");
    await persona(p, "Maria");
    ok(/Maria/.test(await p.locator(".perspectiva-opcao[aria-pressed=true]").innerText()), "troca de persona");
    ok((await p.locator(".perspectiva-opcao", { hasText: "Liderança" }).count()) === 0, "a visão da liderança só existe no último evento");
    for (let i = 0; i < 3; i++) await proximo(p);
    ok((await sessao(p)).rascunho.enviado.corpo === CURTO, "avançar de novo mantém o e-mail enviado");
    await proximo(p);
    await proximo(p);
    await proximo(p);
    await proximo(p);
    ok((await titulo(p)).includes("O que a liderança consegue enxergar"), "chega ao Evento 7");
    ok((await p.locator(".perspectiva-opcao", { hasText: "Liderança" }).count()) === 1, "Evento 7: visão da liderança disponível");

    // Reiniciar.
    await p.getByRole("button", { name: "Reiniciar" }).click();
    await p.waitForSelector("dialog.gaveta[open]");
    await p.locator("dialog.gaveta[open] .botao-principal").click();
    await p.waitForSelector(".intro");
    const s = await sessao(p);
    ok(s.intro && s.passo === 0 && s.registro === "nenhum" && s.rascunho.enviado === null && s.decisao === null && s.rascunho.corpo === SUGESTAO, "reiniciar volta à abertura e apaga arquivo, e-mail e decisão");
    await comecar(p);
    await proximo(p);
    ok((await p.getByRole("button", { name: "Anexar arquivo" }).count()) === 1, "depois de reiniciar, o Evento 2 começa do zero");
    ok(p.erros.length === 0, "nenhum erro no console", p.erros.join(" | "));
    await fechar(p);

    // Dados salvos por versões antigas ou corrompidos: descartados, sem erro.
    const antigos = {
      "versão 7": JSON.stringify({ v: 7, id: "sessao-antiga-1", intro: false, passo: 5, persona: "maria", aba: "painel", evidencia: { conclusao: "impacto_a_tempo" }, rascunho: { corpo: "texto antigo", enviado: { corpo: "texto antigo" } }, decisao: { escolha: "ampliar" } }),
      "versão 8 (antes do Evento 5.1)": JSON.stringify({ v: 8, id: "sessao-v8-12345", intro: false, passo: 5, persona: "maria", aba: "painel", registro: "enviado", rascunho: { corpo: "texto antigo", revisao: null, enviado: { assunto: "x", corpo: "texto antigo", em: 1, origem: "proprio", avaliacao: { prazo: "presente", dependencia: "presente", consequencia: "presente", semApoio: false, fonte: "local" } } }, decisao: { escolha: "pleno", em: 1 }, uso: { revisoes: 0 } }),
      "versão 9 inconsistente": JSON.stringify({ v: 9, id: "sessao-ruim-123", intro: false, passo: 5, persona: "maria", aba: "painel", registro: "nenhum", rascunho: { corpo: "x", revisao: null, enviado: null }, decisao: null, uso: { revisoes: 0 } }),
      "texto corrompido": "{não é json",
    };
    for (const [nome, salvo] of Object.entries(antigos)) {
      const q = await abrir(browser, APP_REAL, { salvo });
      ok((await q.locator(".intro").count()) === 1, `${nome}: abre na tela inicial`);
      t = await corpo(q);
      naoTem(t, "texto antigo", `${nome}: nenhum dado antigo aparece`);
      const n = await sessao(q);
      ok(n.v === 9 && n.passo === 0 && n.rascunho.enviado === null, `${nome}: sessão nova gravada`);
      ok(q.erros.length === 0, `${nome}: nenhum erro no console`, q.erros.join(" | "));
      await fechar(q);
    }
  },

  /* 15. Tamanhos de tela: 1366x768 e celular, em todos os eventos e personas. */
  15: async (browser) => {
    for (const [nome, opcoes] of [
      ["1366x768", { largura: 1366, altura: 768 }],
      ["390x844", { largura: 390, altura: 844, movel: true }],
      ["768x1024", { largura: 768, altura: 1024 }],
    ]) {
      const p = await abrir(browser, APP_REAL, opcoes);
      await cabeNaTela(p, `${nome}, abertura`);
      await comecar(p);
      for (let i = 0; i <= ULTIMO; i++) {
        if (i === 1) {
          await p.getByRole("button", { name: "Anexar arquivo" }).click();
          await cabeNaTela(p, `${nome}, evento 2 com arquivo anexado`);
          await p.locator(".captura-campo").click();
          await p.waitForSelector("dialog.visualizador[open]");
          const v = await p.evaluate(() => {
            const c = document.querySelector(".visualizador-dentro").getBoundingClientRect();
            return { dentro: c.left >= 0 && c.right <= window.innerWidth + 1 && c.top >= 0 && c.bottom <= window.innerHeight + 1, centro: Math.abs(c.left + c.width / 2 - window.innerWidth / 2) };
          });
          ok(v.dentro && v.centro <= 2, `${nome}: prévia inteira na tela e centralizada`, JSON.stringify(v));
          await p.getByRole("button", { name: "Fechar a imagem" }).click();
          await p.getByRole("button", { name: "Enviar", exact: true }).click();
          await p.waitForSelector(".captura-mensagem");
        }
        if (i === 3) {
          await p.getByRole("button", { name: "Abrir o e-mail sugerido" }).click();
          await cabeNaTela(p, `${nome}, evento 4, editor`);
          await enviar(p);
          await enviado(p);
        }
        for (const quem of i === ULTIMO ? ["João", "Maria", "Liderança"] : ["João", "Maria"]) {
          await persona(p, quem);
          for (const tela of quem === "Liderança" ? ["Painel"] : ["Painel", "Slack"]) {
            await aba(p, tela);
            if (quem === "Maria" && tela === "Painel" && i >= 2) {
              const ver = p.getByRole("button", { name: "Ver detalhes" });
              if (await ver.count()) await ver.click();
              const sen = p.locator("details.senioridade:not([open]) summary");
              if (await sen.count()) await sen.click();
            }
            await cabeNaTela(p, `${nome}, evento ${NUMEROS[i]}, ${quem}, ${tela}`);
          }
        }
        if (i < ULTIMO) {
          await persona(p, "João");
          await proximo(p);
        }
      }
      ok(p.erros.length === 0, `${nome}: nenhum erro no console`, p.erros.join(" | "));
      await fechar(p);
    }
  },
};

/* ------------------------------ Execução ------------------------------ */

const pedidos = process.argv.slice(2);
const lista = pedidos.length ? pedidos : Object.keys(CENARIOS);
const browser = await chromium.launch();
for (const n of lista) {
  atual = n;
  console.log(`\nCenário ${n}`);
  try {
    await CENARIOS[n](browser);
  } catch (e) {
    ok(false, "o cenário terminou sem erro de execução", e.message);
    for (const ctx of browser.contexts()) {
      const pg = ctx.pages()[0];
      if (pg) await pg.screenshot({ path: join(SAIDA, `erro-cenario-${n}.png`), fullPage: true }).catch(() => {});
      await ctx.close().catch(() => {});
    }
  }
}
await browser.close();
await modo().catch(() => {});

const falhas = resultados.filter((r) => !r.ok);
writeFileSync(join(SAIDA, "resultados.json"), JSON.stringify(resultados, null, 1));
console.log(`\n${resultados.length - falhas.length} de ${resultados.length} verificações passaram.`);
for (const f of falhas) console.log(`FALHA [cenário ${f.cenario}] ${f.nome}${f.extra ? " :: " + f.extra : ""}`);
process.exit(falhas.length ? 1 : 0);
