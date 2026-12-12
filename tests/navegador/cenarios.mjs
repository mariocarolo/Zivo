// Os 12 cenários de QA da revisão V2, executados em um navegador de verdade (Chromium).
//
// Precisa de três processos locais (ver modelo-substituto.mjs):
//   APP_REAL  (padrão http://localhost:3100): o app com a configuração local, sem modelo substituto.
//   APP       (padrão http://localhost:3101): o app apontando para o modelo substituto de teste.
//   MODELO    (padrão http://127.0.0.1:3199): o modelo substituto.
//
// O que este roteiro prova e o que não prova: ele exercita a interface, as rotas do servidor,
// as regras em código e a validação do texto do modelo. As respostas "do modelo" vêm do
// substituto, inclusive respostas erradas de propósito. Ele NÃO mede a qualidade do modelo
// real: isso é conferido à parte, em produção, com chamadas reais.
//
// Uso: node tests/navegador/cenarios.mjs [número do cenário ...]
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium } = createRequire(import.meta.url)("playwright");

const APP = process.env.APP || "http://localhost:3101";
const APP_REAL = process.env.APP_REAL || "http://localhost:3100";
const MODELO = process.env.MODELO || "http://127.0.0.1:3199";
const SAIDA = process.env.SAIDA || "/tmp/qa-v2";
mkdirSync(SAIDA, { recursive: true });

const SEXTA = "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/09, às 16h? Obrigado, João.";
const URGENTE = "Bruno, preciso da planilha de fornecedores com urgência. Não dá para atrasar de novo.";
const PROPRIO =
  "Bruno, preciso da planilha de fornecedores até quinta, 17/09, ao meio-dia. A Engenharia reservou a sexta para importar e o teste com vocês é na segunda, 21/09. Se chegar depois, teremos que remarcar o teste. Abraço, João";
const RESUMO_MARIA =
  "João apresentou evidência de que comunicou ao cliente, antes do prazo, as consequências de um eventual atraso. A comunicação ocorreu fora do canal oficial do projeto.";
const TEXTO_A = "Delegar ao João a condução da reunião inicial com Compras e Financeiro do próximo cliente. Maria revisa o plano de implantação após a reunião.";
const TEXTO_B = "Delegar ao João a condução da reunião inicial, com uma revisão prévia da pauta e das principais dependências do projeto pela Maria.";
const TEXTO_C = "Propor que João conduza a reunião inicial em conjunto com Maria, assumindo a preparação e a apresentação das principais dependências do projeto.";
/** Qualquer frase que atribua o atraso da Aurora à falta de aviso, ou negue um aviso comprovado. */
const CONTRADIZ = /falta (de|dessa|desse|da) (aviso|explicação|comunicação)[^.]*atras|atrasou o teste|não veio de falta|só soube|leitura fica como estava/i;
const SENIORIDADE = ["Júnior", "Sênior", "senioridade", "Referências internas", "Privado da Maria", "Recomendação do agente", "Relatório do João", "Minha equipe"];

const resultados = [];
let atual = "";
function ok(cond, nome, extra = "") {
  resultados.push({ cenario: atual, nome, ok: !!cond, extra });
  console.log(`  ${cond ? "OK   " : "FALHA"} ${nome}${!cond && extra ? " :: " + String(extra).slice(0, 300) : ""}`);
}

let modoAtual = { defeito: false, falha: 0 };
const dizer = (m) => fetch(`${MODELO}/_modo`, { method: "POST", body: JSON.stringify(m) });
const modo = (m) => dizer((modoAtual = { defeito: false, falha: 0, ...m }));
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
const foto = (p, nome, inteira = true) => p.screenshot({ path: `${SAIDA}/${nome}.png`, fullPage: inteira });
const transbordo = (p) => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const entrar = (p) => p.getByRole("button", { name: /Conhecer o trabalho do João/ }).click();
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
async function anexar(p, arquivo) {
  await imagem("ilegivel");
  const n = await respostas(p);
  await p.setInputFiles('input[type="file"]', arquivo);
  await aguardarResposta(p, n);
}
const ultimoVeredito = (p) => p.locator(".resposta-evidencia").last().innerText();
const abrirEditor = (p) => p.getByRole("button", { name: /Abrir o e-mail sugerido|Continuar o e-mail/ }).click();
async function salvar(p) {
  await p.getByRole("button", { name: "Salvar rascunho" }).click();
  await p.waitForFunction(() => /Sugestão de revisão|Pronto para enviar/.test(document.querySelector(".revisao")?.textContent ?? "") || !!document.querySelector(".editor .falha"), null, { timeout: 30000 });
}
async function enviar(p) {
  await p.getByRole("button", { name: "Simular envio" }).click();
  await p.waitForSelector(".enviado", { timeout: 30000 });
}
/** Vai do início até o e-mail da Bossa, com o exemplo de terça aceito na Aurora. */
async function ateABossa(p, { evidencia = "exemplo" } = {}) {
  await entrar(p);
  await proximo(p);
  if (evidencia === "exemplo") await usarExemplo(p);
  else await usarOutro(p, evidencia);
  await proximo(p);
  await proximo(p);
}
async function escreverEEnviar(p, texto, escolha) {
  await abrirEditor(p);
  await p.locator("#email-corpo").fill(texto);
  await salvar(p);
  if (escolha) await p.getByRole("button", { name: escolha }).click();
  await enviar(p);
}

/* ------------------------------------------------------------------ */

const cenarios = {
  async 1(browser) {
    const { p, erros, api } = await abrir(browser, APP);
    const t0 = await corpo(p);
    ok(t0.includes("Como acompanhar o desempenho de 1.000 pessoas sem esperar seis meses?"), "abertura traz a pergunta do caso");
    ok(t0.includes("Vamos acompanhar 12 semanas de trabalho de João"), "abertura explica o que será acompanhado");
    ok((await p.locator(".intro-pessoas li").count()) === 2 && t0.includes("Gerente de Implantação"), "abertura apresenta João e Maria");
    ok(!/Bom dia, João|Próximo evento/.test(t0), "abertura não mostra o painel antes do clique");
    await foto(p, "c01-abertura", false);
    await entrar(p);
    const t = await conteudo(p);
    ok((await corpo(p)).includes("Evento 1 de 7") && (await corpo(p)).includes("Semana 2"), "primeiro evento é a semana 2");
    for (const s of ["Bom dia, João.", "Analista Pleno de Implantação · Sexta-feira, 21 de agosto", "Seus projetos", "Como estão suas implantações", "Seu próximo foco"]) ok(t.includes(s), `painel inicial traz "${s}"`);
    ok(/Gestão de prazos\s+100%\s+2 de 2 marcos/.test(t), "prazos calculados até 21/08: 2 de 2, 100%", t.slice(0, 400));
    ok(/Aceite na primeira validação\s+100%\s+1 de 1 entrega/.test(t), "aceite calculado até 21/08: 1 de 1, 100%");
    ok(t.includes("Aguardando início do uso."), "adoção em estado neutro");
    for (const futuro of ["02/09", "dois dias úteis", "remarc", "19 de 50", "41 de 50", "75%", "Dica para a próxima"]) ok(!t.includes(futuro), `sem informação futura: "${futuro}"`);
    ok(t.includes("quinta, 27/08, às 12h") && t.includes("segunda, 31/08"), "o foco mostra a dependência da planilha sem revelar o desfecho");
    ok((await p.evaluate(() => scrollY)) === 0, "a página abre no topo do evento");
    ok(await p.locator("#conteudo h2").first().isVisible(), "o conteúdo principal está visível sem rolar");
    await foto(p, "c01-evento1");
    ok(api.filter((a) => a !== "GET /api/status").length === 0, "nenhuma chamada de IA na abertura", api.join(", "));
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 2(browser) {
    const { p, erros } = await abrir(browser, APP);
    await entrar(p);
    const visto = [];
    const conferir = async (onde) => {
      const t = await conteudo(p);
      visto.push(onde);
      for (const s of SENIORIDADE) ok(!t.includes(s), `${onde}: João não vê "${s}"`);
      ok(!/\b(90|85|95|80)%/.test(t), `${onde}: sem percentuais de referência por nível`, (t.match(/.{30}\b(90|85|95|80)%.{20}/) ?? [""])[0]);
    };
    const abrirTudo = () => p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
    await abrirTudo();
    await conferir("E1 painel");
    await proximo(p);
    await usarExemplo(p);
    await conferir("E2 Slack");
    await aba(p, "Painel");
    await abrirTudo();
    await conferir("E2 painel");
    // Gaveta de fontes: cadastro no RH aberto pelo João
    await p.getByRole("button", { name: /Cadastro no sistema de RH/ }).click();
    const gaveta = await p.locator('dialog[open]').innerText();
    ok(!/Nível|Referência|Júnior|Sênior/.test(gaveta), "cadastro de RH aberto pelo João não traz nível nem referência", gaveta.slice(0, 200));
    await p.keyboard.press("Escape");
    await proximo(p);
    await persona(p, "João");
    await abrirTudo();
    await conferir("E3 painel do João");
    await persona(p, "Maria");
    await proximo(p);
    await escreverEEnviar(p, PROPRIO);
    await conferir("E4 Slack");
    await proximo(p);
    await abrirTudo();
    await conferir("E5 painel");
    await aba(p, "Slack");
    await conferir("E5 Slack");
    await proximo(p);
    // E6: a Maria decide; o João vê só a decisão comunicada
    const maria = await conteudo(p);
    ok(maria.includes("Recomendação do agente") && maria.includes("Privado da Maria"), "controle: a Maria vê a recomendação");
    await p.locator("#conteudo details", { hasText: "Indicadores, comportamentos" }).locator("summary").first().click();
    await p.locator("#conteudo details", { hasText: "Referências internas por senioridade" }).last().locator("summary").click();
    const refs = await conteudo(p);
    ok(/Júnior/.test(refs) && /Sênior/.test(refs), "controle: as referências por senioridade existem só no relatório da Maria");
    await foto(p, "c02-maria-referencias");
    await persona(p, "João");
    await abrirTudo();
    await conferir("E6 painel do João, antes da decisão");
    ok(!(await conteudo(p)).includes("reunião inicial"), "antes da decisão, o João não vê a recomendação de delegação");
    await persona(p, "Maria");
    await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
    await persona(p, "João");
    await conferir("E6 painel do João, depois da decisão");
    ok((await conteudo(p)).includes("Você conduz a reunião inicial"), "depois da decisão, o João vê o que foi decidido");
    await aba(p, "Slack");
    await conferir("E6 Slack do João");
    await foto(p, "c02-joao-apos-decisao");
    await proximo(p);
    await persona(p, "João");
    await aba(p, "Painel");
    await conferir("E7 painel do João");
    ok(visto.length >= 10, `superfícies do João conferidas: ${visto.length}`);
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 3(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await entrar(p);
    await proximo(p);
    ok((await corpo(p)).includes("IA Ativa"), "o selo diz IA Ativa (servidor com modelo substituto)");
    ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), "sem registro, a demonstração não avança");
    await usarExemplo(p);
    const v = await ultimoVeredito(p);
    ok(v.includes("O que mudou") && v.includes("Você avisou o cliente antes do prazo"), "o registro de terça muda a leitura: aviso antes do prazo");
    ok(v.includes("Leitura gerada agora pelo modelo de IA") && !v.includes("gravada"), "a resposta é marcada como gerada agora, não como gravada");
    ok(v.includes("continua registrado em 02/09") && v.includes("3 de 4 marcos"), "o resultado não muda: teste em 02/09, 3 de 4");
    ok(!CONTRADIZ.test(v), "sem atribuição de causa no texto do agente");
    const s = await conteudo(p);
    ok(s.includes("O que será registrado no relatório da Maria") && s.includes(RESUMO_MARIA), "o João vê o resumo que vai para a Maria");
    ok(s.includes("não verificado nos sistemas da empresa"), "o João vê que o registro é marcado como não verificado");
    await foto(p, "c03-aurora-evidencia-valida");
    await aba(p, "Painel");
    const painel = await conteudo(p);
    ok(/Aurora\s+3 de 4 · 75%/.test(painel), "painel do João: Aurora segue 3 de 4, 75%", painel.slice(0, 600));
    ok(painel.includes("Dica para a próxima implantação") && painel.includes("e-mail do projeto"), "dica A: registrar o aviso no canal oficial");
    await proximo(p);
    await p.getByRole("button", { name: "Abrir relatório" }).click();
    const m = await conteudo(p);
    ok(m.includes(RESUMO_MARIA), "a Maria lê o resumo verificado");
    ok(!/Sem ela, não conseguimos|WhatsApp|19:12|19h12/.test(m), "a Maria não vê a citação, o canal pessoal nem o horário da mensagem");
    ok(m.includes("não verificado nos sistemas da empresa") && m.includes("não tem como autenticar"), "a Maria vê que é registro do colaborador, sem autenticação");
    ok(m.includes("Sem intervenção") && m.includes("Nenhuma decisão é pedida a você agora"), "o agente não pede intervenção da Maria neste caso");
    await p.getByRole("button", { name: /Registro anexado pelo João/ }).first().click();
    const g = await p.locator('dialog[open]').innerText();
    ok(g.includes(RESUMO_MARIA) && !/Sem ela, não conseguimos|Trecho citado/.test(g), "a fonte aberta pela Maria mostra só o resumo", g.slice(0, 300));
    await foto(p, "c03-maria-fonte-resumo", false);
    await p.keyboard.press("Escape");
    // O João sinaliza a interpretação como incorreta
    await anterior(p);
    await aba(p, "Slack");
    await p.getByRole("button", { name: "A interpretação está incorreta" }).click();
    await proximo(p);
    await p.getByRole("button", { name: /Abrir relatório|Relatório aberto/ }).click().catch(() => {});
    ok((await conteudo(p)).includes("João sinalizou que discorda desta interpretação"), "a discordância do João chega à Maria");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 4(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await entrar(p);
    await proximo(p);
    await usarOutro(p, "outro cliente");
    let v = await ultimoVeredito(p);
    ok(v.includes("Nada muda"), "conversa de outro cliente: nada muda");
    await usarOutro(p, "depois do prazo");
    v = await ultimoVeredito(p);
    ok(v.includes("Nada muda") && /depois do prazo/i.test(v), "mensagem enviada depois do prazo: nada muda", v.slice(0, 200));
    await anexar(p, { name: "lista.txt", mimeType: "text/plain", buffer: Buffer.from("Lista de compras: café, filtro, açúcar.") });
    v = await ultimoVeredito(p);
    ok(v.includes("Nada muda"), "arquivo sem relação: nada muda");
    await anexar(p, { name: "foto.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64") });
    v = await ultimoVeredito(p);
    ok(v.includes("Nada muda"), "imagem sem texto legível: nada muda");
    await p.setInputFiles('input[type="file"]', { name: "x.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4") });
    ok((await conteudo(p)).includes("Formato não aceito"), "PDF recusado no navegador, sem envio ao servidor");
    await aba(p, "Painel");
    ok(/Aurora\s+3 de 4 · 75%/.test(await conteudo(p)), "depois de quatro registros sem efeito, a Aurora segue 3 de 4, 75%");
    ok((await conteudo(p)).includes("não foi possível confirmar"), "dica B: sem evidência confirmada do aviso");
    await aba(p, "Slack");
    // Incompleto: só o prazo
    await usarOutro(p, "só o prazo");
    v = await ultimoVeredito(p);
    ok(v.includes("O que mudou") && v.includes("Prazo reforçado, aviso das consequências em aberto"), "e-mail que só reforça o prazo: muda em parte", v.slice(0, 200));
    // Sem data: o modelo substituto conclui demais, a regra rebaixa
    await anexar(p, { name: "conversa.txt", mimeType: "text/plain", buffer: Buffer.from("André, sem a planilha não conseguimos cadastrar os fornecedores na sexta e o teste de segunda atrasa. Preciso dela até quinta ao meio-dia.") });
    v = await ultimoVeredito(p);
    ok(v.includes("Aviso registrado, data não comprovada"), "explicação sem data: registrada, mas não comprovada como anterior ao prazo", v.slice(0, 200));
    ok(v.includes("divergiram") && v.includes("leitura mais conservadora"), "quando o modelo conclui mais do que os fatos sustentam, vale a regra");
    await foto(p, "c04-evidencias-parciais");
    await proximo(p);
    await p.getByRole("button", { name: "Abrir relatório" }).click();
    const m = await conteudo(p);
    ok(m.includes("Em acompanhamento") && !m.includes(RESUMO_MARIA), "a Maria não recebe o resumo de aviso comprovado quando a data não aparece");
    ok(!/sem a planilha não conseguimos/.test(m), "a Maria não vê o texto do registro");
    await foto(p, "c04-maria-sem-data");
    // Um registro irrelevante depois de um válido não derruba a evidência válida
    await anterior(p);
    await aba(p, "Slack");
    await usarExemplo(p);
    await usarOutro(p, "outro cliente");
    await aba(p, "Painel");
    ok((await conteudo(p)).includes("e-mail do projeto"), "evidência válida preservada depois de um registro irrelevante");
    // Modo defeito: o modelo opina sobre a leitura e sobre a causa; a validação retira
    await modo({ defeito: true });
    const b = await abrir(browser, APP);
    await entrar(b.p);
    await proximo(b.p);
    await usarOutro(b.p, "só o prazo");
    v = await ultimoVeredito(b.p);
    ok(!CONTRADIZ.test(v) && !/por causa da falta/.test(v), "frases do modelo sobre a leitura e a causa do atraso não chegam à tela", v.slice(0, 400));
    ok(v.includes("A validação do protótipo retirou"), "a interface avisa que uma frase do modelo foi retirada");
    await foto(b.p, "c04-validacao-retirou-frase");
    await modo({});
    ok(erros.length === 0 && b.erros.length === 0, "sem erros de console", [...erros, ...b.erros].join(" | "));
    await b.p.context().close();
    await p.context().close();
  },

  async 5(browser) {
    for (const defeito of [true, false]) {
      await modo({ defeito });
      const nome = defeito ? "modelo com o defeito de produção" : "modelo com as instruções novas";
      const { p, erros } = await abrir(browser, APP);
      await entrar(p);
      await proximo(p);
      await usarExemplo(p);
      ok((await ultimoVeredito(p)).includes("Você avisou o cliente antes do prazo"), `${nome}: WhatsApp de terça aceito na Aurora`);
      await proximo(p);
      await proximo(p);
      const slack = await conteudo(p);
      ok(slack.includes("Na Aurora, você explicou antecipadamente as consequências do atraso"), `${nome}: ao chegar na Bossa, o agente reconhece o aviso da Aurora`);
      await abrirEditor(p);
      await p.locator("#email-corpo").fill(SEXTA);
      await salvar(p);
      const rev = await p.locator(".revisao").innerText();
      ok(rev.includes("Sugestão de revisão") && /quinta, 17\/09/.test(rev), `${nome}: a revisão aponta o prazo errado`);
      ok(!CONTRADIZ.test(rev), `${nome}: a revisão não diz que a falta de explicação atrasou o teste da Aurora`, (rev.match(CONTRADIZ) ?? [""])[0]);
      // Dois textos fixos do protótipo citam a Aurora: o bloco de ligação e o aviso da validação. O resto é texto do modelo.
      const semBloco = rev.replace(/O que a Aurora ensina aqui[\s\S]*?não escreve sobre a Aurora\./, "").replace(/A validação do protótipo retirou[^\n]*/, "");
      ok(!/aurora/i.test(semBloco), `${nome}: fora do bloco fixo, a revisão não cita a Aurora`, (semBloco.match(/.{60}aurora.{60}/i) ?? [""])[0]);
      ok(rev.includes("Na Aurora, você explicou antecipadamente as consequências do atraso, por um canal fora do e-mail do projeto."), `${nome}: o bloco fixo é coerente com a evidência aceita`);
      ok(defeito ? rev.includes("O teste com Compras da Bossa está marcado para segunda, 21/09.") : true, `${nome}: a justificativa retirada foi substituída pelo fato do cronograma`);
      ok(rev.includes("A validação do protótipo retirou") === defeito, `${nome}: a tela ${defeito ? "avisa" : "não diz"} que uma frase do modelo foi retirada`);
      await foto(p, `c05-revisao-${defeito ? "defeito" : "novo"}`);
      await p.getByRole("button", { name: "Manter original" }).click();
      await enviar(p);
      const depois = await conteudo(p);
      ok(!CONTRADIZ.test(depois), `${nome}: depois do envio, a conversa não contradiz a evidência da Aurora`);
      ok(depois.includes("Na Aurora, o seu aviso ao cliente aconteceu antes do prazo"), `${nome}: o fechamento da Bossa reconhece o aviso da Aurora`);
      await foto(p, `c05-depois-do-envio-${defeito ? "defeito" : "novo"}`);
      await proximo(p);
      await proximo(p);
      await p.locator("#conteudo details", { hasText: "Indicadores, comportamentos" }).locator("summary").first().click();
      const maria = await conteudo(p);
      ok(maria.includes("Na Aurora, há evidência de aviso ao cliente antes do prazo") && !CONTRADIZ.test(maria), `${nome}: o relatório da Maria na semana 12 segue coerente`);
      ok(erros.length === 0, `${nome}: sem erros de console`, erros.join(" | "));
      await p.context().close();
    }
    await modo({});
  },

  async 6(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await ateABossa(p);
    await abrirEditor(p);
    await p.getByRole("button", { name: "Apagar e escrever o meu" }).click();
    await p.locator("#email-corpo").fill(PROPRIO);
    await salvar(p);
    const rev = await p.locator(".revisao").innerText();
    ok(rev.includes("Pronto para enviar") && rev.includes("Nenhuma mudança sugerida"), "e-mail próprio completo: pronto para enviar, sem sugestões");
    await enviar(p);
    const slack = await conteudo(p);
    ok(/sem sugestão do agente|por conta própria|sem apoio/i.test(slack), "o agente registra que o João explicou a dependência sem apoio", slack.slice(-600));
    await foto(p, "c06-bossa-independente");
    await aba(p, "Painel");
    const painel = await conteudo(p);
    ok(/Bossa\s+3 de 3 · 100%/.test(painel), "Bossa: 3 de 3 marcos vencidos na data", painel.slice(0, 500));
    await proximo(p);
    const adocao = await conteudo(p);
    ok(adocao.includes("38%") && adocao.includes("19 de 50"), "semana 8 a 10: 19 de 50, 38%");
    ok(adocao.includes("confira se a Engenharia tem outras importações na mesma semana"), "dica C: depois de explicar a dependência sem apoio, a dica passa para a capacidade da Engenharia", (adocao.match(/Dica para a próxima implantação\s+[^\n]*/) ?? [""])[0]);
    await proximo(p);
    const maria = await conteudo(p);
    ok(maria.includes(TEXTO_A), "cenário A: delegar com revisão do plano depois");
    await p.locator("#conteudo details", { hasText: "Indicadores, comportamentos" }).locator("summary").first().click();
    ok(/7 de 8/.test(await conteudo(p)) && /87,5%/.test(await conteudo(p)), "relatório na semana 12: 7 de 8 marcos, 87,5%");
    ok(maria.includes("O que ainda é incerto"), "a recomendação vem com as incertezas");
    await foto(p, "c06-maria-cenario-a");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 7(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await ateABossa(p);
    await abrirEditor(p);
    await p.locator("#email-corpo").fill(URGENTE);
    await salvar(p);
    const rev = await p.locator(".revisao").innerText();
    ok(rev.includes("Sugestão de revisão") && rev.includes("Por que cada mudança"), "rascunho vago: a revisão sugere mudanças com justificativa");
    ok(/tom/i.test(rev) && rev.includes("Não dá para atrasar de novo"), "observação de tom privada sobre a expressão exata");
    ok((await p.locator(".diff ins").count()) > 0 && (await p.locator(".diff del").count()) > 0, "a proposta mostra o que entra e o que sai");
    await foto(p, "c07-revisao-com-sugestao");
    await p.getByRole("button", { name: "Aplicar sugestão" }).click();
    ok((await p.locator("#email-corpo").inputValue()).includes("quinta, 17/09"), "a sugestão aplicada vai para o editor");
    await enviar(p);
    const slack = await conteudo(p);
    ok(/depois da revisão|com apoio/i.test(slack), "o agente registra o envio como aplicado com apoio", slack.slice(-500));
    await proximo(p);
    ok(/versão antes de consultar o agente/.test(await conteudo(p)), "dica D: tentar a própria versão antes de consultar o agente");
    await proximo(p);
    const maria = await conteudo(p);
    ok(maria.includes(TEXTO_B), "cenário B: delegar com revisão prévia da pauta");
    ok(maria.includes("Usar o apoio não é falha"), "o relatório não trata o uso do apoio como falha");
    ok(!maria.includes("Não dá para atrasar de novo") && !/observação de tom:/i.test(maria.replace(/O que não chega a você[^\n]*/, "")), "o rascunho e a observação de tom não chegam à Maria");
    await foto(p, "c07-maria-cenario-b");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 8(browser) {
    await modo({});
    const { p, erros } = await abrir(browser, APP);
    await ateABossa(p);
    await escreverEEnviar(p, SEXTA, "Manter original");
    const slack = await conteudo(p);
    ok(/sexta, 18\/09/.test(slack) && /quinta, 17\/09/.test(slack), "o agente registra a data enviada e a do cronograma", slack.slice(-600));
    ok(slack.includes("O teste da Bossa aconteceu hoje, na data combinada"), "o resultado da Bossa é o mesmo: teste na data");
    ok(slack.includes("os registros não mostram se o Bruno cumpriu o prazo por causa do e-mail"), "resultado e comunicação ficam separados");
    await foto(p, "c08-bossa-inadequado");
    await proximo(p);
    const painel = await conteudo(p);
    ok(/Bossa\s+4 de 4 · 100%/.test(painel), "o indicador de prazos da Bossa é igual ao dos outros caminhos: 4 de 4");
    ok(painel.includes("ligue o prazo aos próximos marcos"), "dica E: ligar o prazo aos próximos marcos");
    await proximo(p);
    const maria = await conteudo(p);
    ok(maria.includes(TEXTO_C), "cenário C: condução conjunta");
    ok(maria.includes("Um e-mail não define o desempenho"), "um e-mail inadequado não vira conclusão sobre o desempenho");
    ok(maria.includes("4 de 4 marcos na data combinada"), "o bom resultado da Bossa aparece, separado do comportamento");
    await foto(p, "c08-maria-cenario-c");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 9(browser) {
    await modo({});
    const { p, erros, api } = await abrir(browser, APP);
    await ateABossa(p, { evidencia: "só o prazo" });
    await escreverEEnviar(p, URGENTE, "Aplicar sugestão");
    await proximo(p);
    await proximo(p);
    const antes = api.length;
    let m = await conteudo(p);
    ok(/1\s+decisão pendente|2\s+decisões pendentes/.test(m) && m.includes("Avaliar delegação"), "visão da equipe pede a decisão de delegação");
    ok(m.includes(TEXTO_B), "recomendação inicial: cenário B");
    const pendentes = Number((m.match(/(\d+)\s+decis(ão|ões) pendentes?/) ?? [0, 0])[1]);
    // Aceitar
    await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
    m = await conteudo(p);
    ok(m.includes("Decisão registrada: João conduz; Maria revisa a pauta antes."), "aceitar: decisão registrada");
    ok(Number((m.match(/(\d+)\s+decis(ão|ões) pendentes?/) ?? [0, 0])[1]) === pendentes - 1, "aceitar: uma decisão pendente a menos na visão da equipe");
    ok(m.includes("Revisar a pauta e as dependências com o João antes da reunião"), "aceitar: o acompanhamento da Maria é registrado");
    await foto(p, "c09-aceitou");
    await persona(p, "João");
    ok((await conteudo(p)).includes("Antes dela, a Maria revisa com você a pauta"), "aceitar: o próximo foco do João muda");
    await aba(p, "Slack");
    ok((await conteudo(p)).includes("Você conduz a reunião inicial com Compras e Financeiro do próximo cliente"), "aceitar: o João é avisado no Slack");
    await foto(p, "c09-joao-slack-decisao");
    // Ajustar a supervisão
    await persona(p, "Maria");
    await aba(p, "Painel");
    await p.getByRole("button", { name: "Rever decisão" }).click();
    await p.locator("label.escolha", { hasText: "João e Maria conduzem juntos" }).click();
    await p.getByRole("button", { name: "Registrar decisão" }).click();
    m = await conteudo(p);
    ok(m.includes("Decisão registrada: João e Maria conduzem juntos."), "ajustar: nova decisão registrada");
    await persona(p, "João");
    ok(/em conjunto|junto com a Maria|com a Maria/.test(await conteudo(p)), "ajustar: o foco do João acompanha a nova decisão");
    // Recusar
    await persona(p, "Maria");
    await p.getByRole("button", { name: "Rever decisão" }).click();
    await p.locator("label.escolha", { hasText: "Não delegar agora" }).click();
    ok((await conteudo(p)).includes("Condição para reavaliar"), "recusar: a tela mostra a condição de reavaliação antes de registrar");
    await p.getByRole("button", { name: "Registrar decisão" }).click();
    m = await conteudo(p);
    ok(m.includes("Próximo passo") && m.includes("Condição para reavaliar"), "recusar: próximo passo e condição registrados");
    await foto(p, "c09-recusou");
    await persona(p, "João");
    ok((await conteudo(p)).includes("decidiu não delegar"), "recusar: o João é informado, com o que vem a seguir");
    ok(api.length === antes, "nenhuma chamada de IA para recomendar, decidir ou trocar de papel", api.slice(antes).join(", "));
    // Voltar e mudar a evidência
    await persona(p, "Maria");
    for (let i = 0; i < 4; i++) await anterior(p);
    ok((await corpo(p)).includes("Evento 2 de 7"), "voltou ao evento da Aurora");
    await aba(p, "Slack");
    await usarExemplo(p);
    ok((await ultimoVeredito(p)).includes("Você avisou o cliente antes do prazo"), "nova evidência muda a leitura da Aurora");
    for (let i = 0; i < 4; i++) await proximo(p);
    await persona(p, "Maria");
    await aba(p, "Painel");
    m = await conteudo(p);
    ok(m.includes("As evidências mudaram depois da sua decisão anterior") && m.includes("Reconfirmar"), "a decisão anterior fica pendente de reconfirmação");
    ok(m.includes("Na Aurora, há evidência de aviso ao cliente antes do prazo"), "a recomendação foi recalculada com a nova evidência");
    await foto(p, "c09-reconfirmar");
    await persona(p, "João");
    ok(!(await conteudo(p)).includes("decidiu não delegar"), "enquanto não é reconfirmada, a decisão antiga não aparece para o João");
    await persona(p, "Maria");
    await p.locator("label.escolha", { hasText: "revisa a pauta antes" }).click();
    await p.getByRole("button", { name: "Reconfirmar decisão" }).click();
    ok((await conteudo(p)).includes("Decisão registrada: João conduz; Maria revisa a pauta antes."), "reconfirmada com a nova base");
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 10(browser) {
    await modo({});
    const { p, erros, api } = await abrir(browser, APP);
    await ateABossa(p);
    await escreverEEnviar(p, PROPRIO);
    await proximo(p);
    await proximo(p);
    await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
    const equipeMaria = await conteudo(p);
    const num = (t, rotulo) => Number((t.match(new RegExp(`(\\d+)\\s+${rotulo}`)) ?? [0, NaN])[1]);
    const dec = num(equipeMaria, "decis(ão|ões) pendentes?");
    const antes = api.length;
    await proximo(p);
    ok((await corpo(p)).includes("Liderança"), "a perspectiva da liderança aparece no último evento");
    await p.locator("#conteudo details", { hasText: "Ver por equipe" }).locator("summary").click();
    await p.locator("#conteudo details", { hasText: /Ver os 12 atrasos/ }).locator("summary").click();
    const t = await conteudo(p);
    const linhas = await p.locator("#conteudo table").first().locator("tbody tr").evaluateAll((trs) => trs.map((tr) => [...tr.children].map((c) => c.textContent.trim())));
    const corpoTab = linhas.filter((l) => !/^Total/i.test(l[0]));
    const total = linhas.find((l) => /^Total/i.test(l[0]));
    ok(corpoTab.length === 4 && !!total, "tabela por equipe: 4 equipes e uma linha de total", JSON.stringify(linhas));
    if (total) {
      for (let c = 1; c < total.length; c++) {
        const soma = corpoTab.reduce((n, l) => n + Number(l[c]), 0);
        ok(soma === Number(total[c]), `coluna ${c} da tabela: a soma das equipes (${soma}) fecha com o total (${total[c]})`);
      }
      ok(Number(total[1]) === 46 && t.includes("46 pessoas em 4 equipes"), "46 pessoas em 4 equipes");
      const maria = corpoTab.find((l) => /Maria/.test(l[0]));
      ok(maria && Number(maria[1]) === 12 && Number(maria[2]) === dec, "a linha da Maria fecha com a visão da equipe dela", JSON.stringify(maria) + " dec=" + dec);
    }
    ok(t.includes("Em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia."), "padrão organizacional com o texto combinado");
    const atrasos = await p.locator("#conteudo table").nth(1).locator("tbody tr").evaluateAll((trs) => trs.map((tr) => tr.textContent));
    ok(atrasos.length === 12 && atrasos.filter((x) => /Sim/.test(x)).length === 8, "os 12 atrasos listados sustentam o 8 de 12", `${atrasos.length} linhas`);
    ok(t.includes("não uma causa comprovada") && !/\bcausou\b|\bé a causa\b|por culpa/.test(t), "correlação apresentada sem afirmar causa");
    ok(t.includes("Incluir uma validação de capacidade da Engenharia antes de confirmar as datas de implantação com novos clientes."), "proposta do agente com o texto combinado");
    ok(t.includes("depende de decisão humana"), "a mudança de processo depende de decisão humana");
    const semAvisos = t.replace(/Não há ranking, nota\s+nem previsão sobre pessoas\./, "").replace("não um ranking de equipes", "");
    ok(!/ranking|pontuação|\bnota\b|score|previsão|probabilidade|\b\dº\b|posição/i.test(semAvisos), "sem ranking, nota ou previsão sobre pessoas ou equipes", (semAvisos.match(/.{40}(ranking|pontuação|\bnota\b|score|previsão|probabilidade|\b\dº\b|posição).{40}/i) ?? [""])[0]);
    ok((await p.locator("#conteudo table").first().locator("thead th").allInnerTexts()).every((h) => !/posição|ranking|nota/i.test(h)), "a tabela por equipe não tem coluna de posição nem de nota");
    ok(!/WhatsApp|Sem ela, não conseguimos|rascunho do João/i.test(t), "nenhuma comunicação privada na visão da liderança");
    await p.getByRole("button", { name: "Encaminhar proposta para validação" }).click();
    const t2 = await conteudo(p);
    ok(/encaminhada/i.test(t2) && /simulad/i.test(t2), "encaminhar a proposta é uma ação simulada e registrada", (t2.match(/.{0,80}encaminhada.{0,120}/i) ?? [""])[0]);
    ok((await conteudo(p)).includes("Como um piloto mediria o resultado"), "as cinco medidas do piloto estão na visão da liderança");
    for (const medida of ["Tempo até o feedback útil", "Aplicação do feedback na próxima entrega comparável", "Tempo gasto pelos gestores com gestão de desempenho", "Percepção dos colaboradores sobre utilidade e justiça", "Sucesso após a delegação"]) ok(t.includes(medida), `medida do piloto: ${medida}`);
    ok(!/R\$|ROI/.test(t), "sem retorno financeiro inventado");
    ok(await p.locator(".aba", { hasText: "Slack" }).isDisabled(), "a liderança não tem acesso a conversas do Slack");
    await p.evaluate(() => document.querySelectorAll("#conteudo details").forEach((d) => (d.open = true)));
    await foto(p, "c10-lideranca");
    ok(api.length === antes, "nenhuma chamada de IA na visão da liderança", api.slice(antes).join(", "));
    ok(erros.length === 0, "sem erros de console", erros.join(" | "));
    await p.context().close();
  },

  async 11(browser) {
    // (a) Configuração real local: o serviço de IA recusa a credencial deste ambiente.
    const a = await abrir(browser, APP_REAL);
    const estado = await (await fetch(`${APP_REAL}/api/status`)).json();
    console.log("  estado da IA no servidor local sem substituto:", JSON.stringify(estado));
    if (estado.ia === "inativa") {
      await entrar(a.p);
      await proximo(a.p);
      ok((await corpo(a.p)).includes("IA Inativa"), "IA indisponível: o selo diz IA Inativa");
      ok(await a.p.getByRole("button", { name: "Anexar evidência própria" }).isDisabled(), "IA indisponível: envio de arquivo próprio desligado, com explicação");
      await usarExemplo(a.p);
      const v = await ultimoVeredito(a.p);
      ok(v.includes("Leitura gravada, não gerada agora") && !v.includes("gerada agora pelo modelo"), "a resposta gravada é identificada como gravada, nunca como ao vivo");
      ok(v.includes("Você avisou o cliente antes do prazo") && !v.includes("A validação do protótipo retirou"), "a resposta gravada passa pela mesma regra e pela mesma validação, sem cortes");
      await foto(a.p, "c11-inativa-evidencia");
      await proximo(a.p);
      await proximo(a.p);
      await abrirEditor(a.p);
      ok((await a.p.locator("#email-corpo").getAttribute("readonly")) !== null || (await a.p.locator(".editor").innerText()).includes("Para escrever outro texto, a IA precisa estar ativa"), "IA indisponível: o editor explica por que só o e-mail sugerido vale");
      await salvar(a.p);
      ok((await a.p.locator(".revisao").innerText()).includes("Revisão gravada, não gerada agora"), "a revisão gravada é identificada como gravada");
      await enviar(a.p);
      await proximo(a.p);
      await proximo(a.p);
      ok((await conteudo(a.p)).includes(TEXTO_B), "com a IA inativa, a história chega à decisão (cenário B, texto partiu da sugestão)");
      await a.p.getByRole("button", { name: "Aceitar a recomendação" }).click();
      await proximo(a.p);
      ok((await conteudo(a.p)).includes("Em 8 dos últimos 12 atrasos"), "com a IA inativa, a história chega à visão da liderança");
      ok(a.api.every((x) => x === "GET /api/status"), "com a IA inativa, nenhuma rota de IA é chamada", a.api.join(", "));
      ok(a.erros.length === 0, "sem erros de console", a.erros.join(" | "));
    } else {
      ok(true, "servidor local com IA ativa: o caso (a) não se aplica neste ambiente");
    }
    await a.p.context().close();

    // (b) O serviço falha no meio da sessão: erro claro, rascunho preservado, nova tentativa.
    await modo({ falha: 500 });
    const b = await abrir(browser, APP);
    await entrar(b.p);
    await proximo(b.p);
    await b.p.getByRole("button", { name: "Usar exemplo" }).click();
    await b.p.waitForSelector(".falha", { timeout: 60000 });
    const f = await b.p.locator(".falha").innerText();
    ok(/Tentar|de novo/i.test(f) && !(await conteudo(b.p)).includes("Você avisou o cliente antes do prazo"), "falha na leitura: erro com nova tentativa, sem resposta inventada", f.slice(0, 200));
    ok(!(await conteudo(b.p)).includes("gerada agora"), "nada é apresentado como resposta do modelo quando a chamada falha");
    await foto(b.p, "c11-falha-evidencia");
    await modo({});
    const n = await respostas(b.p);
    await b.p.locator(".falha").getByRole("button").first().click();
    await aguardarResposta(b.p, n);
    ok((await ultimoVeredito(b.p)).includes("Você avisou o cliente antes do prazo"), "a nova tentativa funciona quando o serviço volta");
    await proximo(b.p);
    await proximo(b.p);
    await abrirEditor(b.p);
    await b.p.locator("#email-corpo").fill(URGENTE);
    await modo({ falha: 500 });
    await b.p.getByRole("button", { name: "Salvar rascunho" }).click();
    await b.p.waitForSelector(".editor .falha", { timeout: 60000 });
    ok((await b.p.locator("#email-corpo").inputValue()) === URGENTE, "falha na revisão: o rascunho continua no editor");
    await b.p.reload({ waitUntil: "networkidle" });
    await abrirEditor(b.p).catch(() => {});
    ok((await b.p.locator("#email-corpo").inputValue()) === URGENTE, "o rascunho sobrevive a recarregar a página");
    await foto(b.p, "c11-falha-revisao");
    await modo({});
    await b.p.getByRole("button", { name: "Revisar novamente" }).click();
    await b.p.waitForFunction(() => /Sugestão de revisão/.test(document.querySelector(".revisao")?.textContent ?? ""), null, { timeout: 30000 });
    ok(true, "depois da falha, a revisão volta a funcionar com o mesmo rascunho");
    await b.p.context().close();

    // (c) ?ia=inativa força o modo com respostas gravadas
    const c = await abrir(browser, `${APP}/?ia=inativa`);
    await entrar(c.p);
    await proximo(c.p);
    ok((await corpo(c.p)).includes("IA Inativa"), "?ia=inativa mostra a demonstração com respostas gravadas");
    await c.p.context().close();
  },

  async 12(browser) {
    await modo({});
    const telas = [
      { nome: "1366x768", largura: 1366, altura: 768 },
      { nome: "1440x900", largura: 1440, altura: 900 },
      { nome: "1920x1080", largura: 1920, altura: 1080 },
      { nome: "celular-390x844", largura: 390, altura: 844, movel: true },
    ];
    for (const tela of telas) {
      const { p, erros, api } = await abrir(browser, APP, tela);
      const medir = async (onde) => {
        const sobra = await transbordo(p);
        ok(sobra <= 0, `${tela.nome} · ${onde}: sem rolagem horizontal`, `${sobra}px`);
        const fora = await p.evaluate(() => {
          const w = document.documentElement.clientWidth;
          return [...document.querySelectorAll("#conteudo *, .roteiro *, .topo *")].filter((e) => {
            const r = e.getBoundingClientRect();
            return r.width > 0 && (r.right > w + 1 || r.left < -1) && getComputedStyle(e).position !== "fixed" && !e.closest(".so-leitor") && !e.classList.contains("so-leitor");
          }).length;
        });
        ok(fora === 0, `${tela.nome} · ${onde}: nenhum elemento cortado na lateral`, `${fora} elementos`);
        await foto(p, `c12-${tela.nome}-${onde.replace(/[^a-z0-9]+/gi, "-")}`);
      };
      await medir("abertura");
      await entrar(p);
      await medir("e1");
      await proximo(p);
      ok((await p.evaluate(() => scrollY)) < 5 || (await p.locator(".roteiro h1").isVisible()), `${tela.nome}: ao avançar, a tela volta ao início do novo evento`);
      await usarExemplo(p);
      await medir("e2-slack");
      await aba(p, "Painel");
      await medir("e2-painel");
      await proximo(p);
      await p.getByRole("button", { name: "Abrir relatório" }).click();
      await medir("e3-relatorio");
      await proximo(p);
      await abrirEditor(p);
      await p.locator("#email-corpo").fill(URGENTE);
      await salvar(p);
      await medir("e4-editor-com-revisao");
      await p.getByRole("button", { name: "Aplicar sugestão" }).click();
      await enviar(p);
      await medir("e4-enviado");
      const chamadasDeIA = api.filter((a) => a !== "GET /api/status").length;
      await proximo(p);
      await medir("e5");
      await proximo(p);
      await medir("e6");
      await p.getByRole("button", { name: "Aceitar a recomendação" }).click();
      await proximo(p);
      await medir("e7");
      // navegação: voltar, trocar de papel, abrir e fechar gavetas, recarregar
      for (let i = 0; i < 6; i++) await anterior(p);
      ok((await corpo(p)).includes("Evento 1 de 7"), `${tela.nome}: voltar até o primeiro evento`);
      for (let i = 0; i < 6; i++) await proximo(p);
      ok((await corpo(p)).includes("Evento 7 de 7"), `${tela.nome}: avançar de novo até o último evento, com as escolhas preservadas`);
      await persona(p, "Maria");
      await persona(p, "João");
      await aba(p, "Slack");
      await aba(p, "Painel");
      await persona(p, "Liderança");
      await p.getByRole("button", { name: "Sobre a demonstração" }).click();
      const sobre = p.locator('dialog[open]');
      ok(await sobre.isVisible(), `${tela.nome}: "Sobre a demonstração" abre`);
      if (tela.nome === "1440x900") {
        const st = await sobre.innerText();
        ok(/três pontos|3 pontos/.test(st) && /gravad/.test(st) && /regra/.test(st), "Sobre a demonstração explica o que é IA ao vivo, o que é gravado e o que é regra");
        await foto(p, "c12-sobre", false);
      }
      await p.keyboard.press("Escape");
      ok(!(await sobre.isVisible().catch(() => false)), `${tela.nome}: Esc fecha a gaveta`);
      await p.reload({ waitUntil: "networkidle" });
      ok((await corpo(p)).includes("Evento 7 de 7"), `${tela.nome}: recarregar mantém o ponto da demonstração`);
      ok(api.filter((a) => a !== "GET /api/status").length === chamadasDeIA, `${tela.nome}: nenhuma chamada de IA ao navegar, trocar de papel, abrir gavetas ou recarregar`, api.join(", "));
      // reiniciar
      await p.getByRole("button", { name: "Reiniciar" }).first().click();
      await p.locator('dialog[open]').getByRole("button", { name: "Reiniciar" }).click();
      ok((await corpo(p)).includes("Como acompanhar o desempenho de 1.000 pessoas"), `${tela.nome}: reiniciar volta à abertura`);
      await entrar(p);
      await proximo(p);
      ok(await p.getByRole("button", { name: /Próximo evento/ }).isDisabled(), `${tela.nome}: depois de reiniciar, nada da sessão anterior permanece`);
      ok(erros.length === 0, `${tela.nome}: sem erros de console`, erros.join(" | "));
      await p.context().close();
    }
    // redimensionar não chama a IA
    const { p, api } = await abrir(browser, APP);
    await entrar(p);
    await proximo(p);
    await usarExemplo(p);
    const n = api.length;
    for (const [w, h] of [[1366, 768], [800, 900], [390, 844], [1920, 1080]]) {
      await p.setViewportSize({ width: w, height: h });
      await p.waitForTimeout(150);
    }
    ok(api.length === n, "redimensionar a janela não faz chamadas", api.slice(n).join(", "));
    ok((await pedidosAoModelo()).every((t) => ["evidencia", "revisao", "registro", "status"].includes(t)), "o modelo só recebeu os três tipos de pedido previstos, além da verificação de estado");
    await p.context().close();
  },
};

const pedidos = process.argv.slice(2);
const lista = pedidos.length ? pedidos : Object.keys(cenarios);
const browser = await chromium.launch();
for (const n of lista) {
  atual = `Cenário ${n}`;
  console.log(`\n${atual}`);
  try {
    await cenarios[n](browser);
  } catch (e) {
    ok(false, "o cenário terminou sem interrupção", e.message.split("\n")[0]);
  }
}
await browser.close();
await modo({});

console.log("\nResumo");
let falhas = 0;
for (const n of lista) {
  const r = resultados.filter((x) => x.cenario === `Cenário ${n}`);
  const f = r.filter((x) => !x.ok);
  falhas += f.length;
  console.log(`  Cenário ${n}: ${r.length - f.length} de ${r.length} verificações passaram${f.length ? " · FALHAS: " + f.map((x) => x.nome).join("; ") : ""}`);
}
process.exit(falhas ? 1 : 0);
