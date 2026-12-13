import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { conciliar, derivarConclusao, type AnaliseEvidencia, type Conclusao, type FatosEmail, type RespostaEvidencia } from "../lib/ai/tipos";
import { EsquemaEvidencia, EsquemaRevisao } from "../lib/ai/esquemas";
import { semClienteA, semVeredito, validarAnalise, validarRevisao } from "../lib/ai/validacao";
import { dataComDia, dataCurta, dataLonga, dataLongaMaiuscula, diasUteisEntre, hora, pct, pontos } from "../lib/datas";
import { NIVEIS, ORDEM_NIVEIS, efeitosDaDecisao, recomendacao } from "../lib/delegacao";
import { TEXTO_DICA, dicas } from "../lib/dicas";
import { diferencas } from "../lib/diferencas";
import { SEM_INTERVENCAO, equipe } from "../lib/equipe";
import { ROTULO_DO_REGISTRO, fatosClienteA, fatosDaLeitura, fatosParaModelo, resumoParaMaria } from "../lib/fatos";
import { ANALISE_GRAVADA, REVISAO_GRAVADA, evidenciaGravada, revisaoGravada, valeRevisaoGravada } from "../lib/gravadas";
import { adocao, prazos } from "../lib/kpi";
import { ATRASOS, PROPOSTA, lideranca } from "../lib/lideranca";
import { EMAILS_ADOCAO, EMAILS_CLIENTE_A, EMPRESA, ETAPAS, KPIS, KPIS_ORDEM, PESSOAS, PLANILHAS, SUGESTAO_CLIENTE_B, WHATSAPP_EXEMPLO, nomeDaEtapa } from "../lib/records";
import {
  PASSOS,
  PASSO_ADOCAO,
  PASSO_CLIENTE_A,
  PASSO_CLIENTE_B,
  PASSO_DECISAO,
  PASSO_EQUIPE,
  PASSO_LIDERANCA,
  ROTULO_APRENDIZADO,
  baseDaDecisao,
  classificarEnvio,
  decisaoDesatualizada,
  decisaoVigente,
  hojeDe,
  leituraCasoA,
  leituraDepois,
  momento,
  podeAnexar,
  podeEscrever,
  sessaoInicial,
  situacaoClienteB,
  travaDoPasso,
  type Envio,
  type NivelAutonomia,
  type Sessao,
} from "../lib/sessao";
import {
  CONVERSA,
  PERGUNTA_CLIENTE_A,
  QUINZENA_ABERTA,
  TESTE_CONTINUA,
  emailAoBruno,
  feedbackClienteA,
  focoJoao,
  hojeMaria,
  medidasPiloto,
  observacoes,
  observamos,
  projetos,
  relatorioMaria,
} from "../lib/textos";

/* ------------------------------------------------------------------ */
/* Apoio                                                               */
/* ------------------------------------------------------------------ */

const analise = (parcial: Partial<AnaliseEvidencia> = {}): AnaliseEvidencia => ({
  legivel: true,
  tipo_registro: "captura_de_conversa",
  transcricao: "",
  assunto: "planilha_fornecedores_cliente_a",
  trecho: "Sem ela, não conseguimos cadastrar os fornecedores na sexta",
  mostra_prazo: true,
  mostra_impacto: true,
  momento: "antes_do_prazo",
  momento_base: "data_visivel",
  momento_detalhe: "",
  comprova: "",
  nao_comprova: "",
  conclusao: "impacto_a_tempo",
  ...parcial,
});

const comEvidencia = (s: Sessao, c: Conclusao): Sessao => {
  const a = analise({ conclusao: c, trecho: "TRECHO-PRIVADO-DO-WHATSAPP", transcricao: "TRANSCRICAO-PRIVADA" });
  const resposta: RespostaEvidencia = { analise: a, conclusao: c, divergiu: false, trechoConfere: null, modelo: "teste", ms: 1 };
  const base = { ...s, passo: Math.max(s.passo, PASSO_CLIENTE_A) };
  return { ...base, evidencias: [...s.evidencias, { id: `e${s.evidencias.length}`, nome: "x.png", tipo: "imagem", origem: "upload", em: 0, gravada: false, antes: leituraCasoA(base), resposta }] };
};

const fatos = (f: Partial<FatosEmail> = {}): FatosEmail => ({ prazo: "correto", data_citada: "", impacto: "presente", pedido: "claro", ...f });

const comEnvio = (s: Sessao, env: Partial<Envio> = {}): Sessao => ({
  ...s,
  rascunho: { ...s.rascunho, enviado: { assunto: "a", corpo: "c", em: 0, fatos: fatos(), ...env } },
});

const noPasso = (s: Sessao, passo: number): Sessao => ({ ...s, passo });
const inicio = (): Sessao => ({ ...sessaoInicial(), intro: false });
const decidir = (s: Sessao, escolha: NivelAutonomia): Sessao => ({ ...s, decisao: { escolha, base: baseDaDecisao(s), em: 0 } });

/** Sessão completa: registro no Cliente A com a conclusão dada e e-mail enviado ao Bruno com os fatos dados. */
const historia = (c: Conclusao | null, f: Partial<FatosEmail> | null, passo: number): Sessao => {
  let s = inicio();
  if (c) s = comEvidencia(s, c);
  if (f) s = comEnvio(s, { fatos: fatos(f) });
  return noPasso(s, passo);
};

/** Todo texto que a Maria e a liderança podem ler em uma sessão, no evento em que ela está. */
const tudoDaGestao = (s: Sessao) =>
  JSON.stringify([
    relatorioMaria(s),
    equipe(s),
    observacoes(s),
    ...(s.passo >= PASSO_DECISAO ? [recomendacao(s), efeitosDaDecisao(s)] : []),
    ...(s.passo >= PASSO_LIDERANCA ? [lideranca(s), medidasPiloto(s)] : []),
  ]);

/** Todo texto fixo que o João pode ler no painel e na conversa. */
const tudoDoJoao = (s: Sessao) => JSON.stringify([observamos(s), dicas(s), focoJoao(s), projetos(s), emailAoBruno(s, "joao"), feedbackClienteA(leituraCasoA(s))]);

function arquivos(dir: string, ext: RegExp): string[] {
  return readdirSync(dir).flatMap((nome) => {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) return nome === "node_modules" || nome.startsWith(".") ? [] : arquivos(caminho, ext);
    return ext.test(nome) ? [caminho] : [];
  });
}

/* ------------------------------------------------------------------ */
/* 1. Consistência global                                              */
/* ------------------------------------------------------------------ */

test("sete eventos em três capítulos, em ordem, com as datas da história", () => {
  assert.deepEqual(PASSOS.map((p) => p.id), ["inicio", "clienteA", "equipe", "clienteB", "adocao", "decisao", "lideranca"]);
  assert.deepEqual(PASSOS.map((p) => p.capitulo), [1, 1, 1, 2, 2, 3, 3]);
  const datas = PASSOS.map((_, i) => hojeDe(noPasso(inicio(), i)));
  assert.deepEqual(datas, ["2026-08-21", "2026-09-03", "2026-09-04", "2026-09-14", "2026-10-16", "2026-10-30", "2026-10-30"]);
  assert.equal(hojeDe(comEnvio(noPasso(inicio(), PASSO_CLIENTE_B))), "2026-09-21");
  assert.equal(PASSOS[PASSO_ADOCAO].titulo, "19 de 50 usuários fizeram um pedido. João já havia tomado uma iniciativa.");
  assert.equal(PASSOS[PASSO_DECISAO].titulo, "Quanta autonomia João deve ter na próxima implantação?");
});

test("nomes antigos, o indicador removido e os rótulos de apoio não aparecem em nenhum arquivo do produto", () => {
  const proibidos: [string, RegExp][] = [
    ["Aurora", /aurora/i],
    ["Bossa", /bossa/i],
    ["ABC Software", /\bABC\b/],
    ["marcos (agora, etapas)", /(?<![\p{L}])marcos?(?![\p{L}])/iu],
    ["Aceite na primeira validação", /aceite na primeira|primeira valida[çc][ãa]o/i],
    ["Cadastro no sistema de RH", /cadastro no sistema de RH/i],
    ["Aplicado com/sem apoio", /(com|sem) apoio do agente|aplicado (com|sem) apoio|sem consultar o agente|antes de consultar o agente/i],
    ["relatório de centro de custo", /centro de custo/i],
    ["colaboradora Ana", /(?<![\p{L}])Ana(?![\p{L}])/u],
  ];
  const fontes = [
    ...arquivos("app", /\.(tsx?|css)$/),
    ...arquivos("components", /\.tsx?$/),
    ...arquivos("lib", /\.ts$/),
    ...arquivos("scripts", /\.mjs$/),
    ...arquivos("public", /\.(eml|txt|svg|json)$/),
    ...arquivos("tests/navegador/respostas", /\.json$/),
  ];
  assert.ok(fontes.length > 40, "a varredura precisa alcançar os arquivos do produto");
  for (const arquivo of fontes) {
    const texto = readFileSync(arquivo, "utf8");
    for (const [nome, re] of proibidos) assert.ok(!re.test(texto), `${arquivo} ainda contém “${nome}”`);
  }
});

test("a Z Software é o cliente fictício; João e Maria têm os papéis pedidos; a Maria lidera 10 pessoas", () => {
  assert.equal(EMPRESA, "Z Software");
  assert.equal(PESSOAS.joao.cargo, "Analista Pleno de Implantação");
  assert.equal(PESSOAS.maria.cargo, "Gerente de Implantação");
  assert.equal(PESSOAS.maria.diretos, 10);
  assert.equal(PESSOAS.andre.empresa, "Cliente A");
  assert.equal(PESSOAS.bruno.empresa, "Cliente B");
});

test("datas no formato DD/Mmm e horas no formato 12h, 09h10", () => {
  assert.equal(dataCurta("2026-08-21"), "21/Ago");
  assert.equal(dataCurta("2026-09-04"), "04/Set");
  assert.equal(dataCurta("2026-10-13"), "13/Out");
  assert.equal(dataLonga("2026-08-21"), "sexta-feira, 21/Ago");
  assert.equal(dataLongaMaiuscula("2026-08-21"), "Sexta-feira, 21/Ago");
  assert.equal(dataComDia("2026-08-27"), "quinta, 27/Ago");
  assert.equal(hora("2026-08-27T12:00"), "12h");
  assert.equal(hora("2026-08-24T09:10"), "09h10");
  assert.equal(hora("2026-08-27T14:05"), "14h05");
  assert.equal(pontos(44), "+44 p.p.");
});

test("nenhum texto fixo mostra data no formato antigo (27/08, 27 de agosto, 12:00)", () => {
  const sessoes = [
    ...PASSOS.map((_, i) => historia("impacto_a_tempo", {}, i)),
    ...PASSOS.map((_, i) => historia(null, { prazo: "incorreto", impacto: "ausente" }, i)),
    decidir(historia("impacto_a_tempo", {}, PASSO_DECISAO), "pontual"),
  ];
  const fixos = JSON.stringify([PERGUNTA_CLIENTE_A, CONVERSA, QUINZENA_ABERTA, TEXTO_DICA, PROPOSTA, EMAILS_CLIENTE_A, EMAILS_ADOCAO, SUGESTAO_CLIENTE_B, WHATSAPP_EXEMPLO.texto, NIVEIS, ETAPAS.map((e) => e.remarcacao?.motivo ?? "")]);
  for (const texto of [fixos, ...sessoes.map((s) => tudoDoJoao(s) + tudoDaGestao(s))]) {
    // As datas ISO internas (2026-08-21) ficam fora: só interessa o que é frase.
    const frases = texto.replace(/\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?/g, "");
    assert.ok(!/\b\d{1,2}\/\d{2}\b/.test(frases), `data numérica: ${frases.match(/.{30}\b\d{1,2}\/\d{2}\b.{10}/)?.[0]}`);
    assert.ok(!/\d{1,2} de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/i.test(frases), "data por extenso");
    assert.ok(!/\b\d{1,2}:\d{2}\b/.test(frases), `hora com dois-pontos: ${frases.match(/.{30}\b\d{1,2}:\d{2}\b.{10}/)?.[0]}`);
  }
});

/* ------------------------------------------------------------------ */
/* 2. Só dois indicadores                                              */
/* ------------------------------------------------------------------ */

test("existem exatamente dois indicadores: Gestão de Prazos e Adoção do Cliente", () => {
  assert.deepEqual(KPIS_ORDEM, ["prazos", "adocao"]);
  assert.deepEqual(Object.keys(KPIS).sort(), ["adocao", "prazos"]);
  assert.equal(KPIS.prazos.nome, "Gestão de Prazos");
  assert.equal(KPIS.adocao.nome, "Adoção do Cliente");
  for (const i of PASSOS.keys()) {
    const s = historia("impacto_a_tempo", {}, i);
    assert.deepEqual(relatorioMaria(s).linhas.map((l) => l.kpi), ["prazos", "adocao"]);
    assert.deepEqual(Object.keys(observamos(s)).sort(), ["adocao", "prazos"]);
  }
});

/* ------------------------------------------------------------------ */
/* 3. Etapas e contas                                                  */
/* ------------------------------------------------------------------ */

test("dez etapas por cliente; o único atraso é o teste do Cliente A (31/Ago para 02/Set)", () => {
  for (const c of ["a", "b"] as const) assert.equal(ETAPAS.filter((e) => e.cliente === c).length, 10);
  const atrasadas = ETAPAS.filter((e) => e.realizado > e.combinado);
  assert.deepEqual(atrasadas.map((e) => e.id), ["a-7"]);
  assert.equal(atrasadas[0].combinado, "2026-08-31");
  assert.equal(atrasadas[0].realizado, "2026-09-02");
  assert.equal(diasUteisEntre(atrasadas[0].combinado, atrasadas[0].realizado), 2);
  assert.equal(PLANILHAS.a.testeCombinado.slice(0, 10), "2026-08-31");
  assert.equal(PLANILHAS.a.testeRealizado.slice(0, 10), "2026-09-02");
  // Etapas fora da história têm nome genérico.
  assert.equal(nomeDaEtapa(ETAPAS[0]), "Etapa 1");
  assert.equal(nomeDaEtapa(ETAPAS.find((e) => e.id === "a-7")!), "Etapa 7: Teste do pedido de compra com Compras");
});

test("Gestão de Prazos: 9/10 no Cliente A, 10/10 no Cliente B, 19/20 = 95% no consolidado", () => {
  const p = prazos("2026-10-30");
  assert.deepEqual([p.porCliente.a!.num, p.porCliente.a!.den, p.porCliente.a!.valor], [9, 10, 90]);
  assert.deepEqual([p.porCliente.b!.num, p.porCliente.b!.den, p.porCliente.b!.valor], [10, 10, 100]);
  assert.deepEqual([p.num, p.den, p.valor], [19, 20, 95]);
  assert.equal(pct(p.num, p.den), "95%");
});

test("em cada evento, o indicador conta só as etapas que já venceram naquela data", () => {
  const esperado: [string, number, number][] = [
    ["2026-08-21", 4, 4],
    ["2026-09-03", 8, 9],
    ["2026-09-04", 9, 10],
    ["2026-09-14", 11, 12],
    ["2026-09-21", 14, 15],
    ["2026-10-16", 18, 19],
    ["2026-10-30", 19, 20],
  ];
  for (const [data, num, den] of esperado) {
    const p = prazos(data);
    assert.deepEqual([p.num, p.den], [num, den], data);
    assert.equal((p.porCliente.a?.den ?? 0) + (p.porCliente.b?.den ?? 0), den, `${data}: os projetos somam o consolidado`);
    assert.equal((p.porCliente.a?.num ?? 0) + (p.porCliente.b?.num ?? 0), num);
  }
  assert.equal(prazos("2026-08-21").porCliente.b, undefined, "o Cliente B ainda não começou em 21/Ago");
});

test("os cartões de projeto usam as mesmas contas do indicador", () => {
  for (const i of PASSOS.keys()) {
    const s = historia("impacto_a_tempo", {}, i);
    const p = prazos(hojeDe(s));
    for (const x of projetos(s)) {
      assert.equal(x.total, 10);
      assert.deepEqual(x.etapas ? [x.etapas.num, x.etapas.den] : null, p.porCliente[x.cliente] ? [p.porCliente[x.cliente]!.num, p.porCliente[x.cliente]!.den] : null);
    }
  }
  const fim = projetos(historia("impacto_a_tempo", {}, PASSO_DECISAO));
  assert.deepEqual(fim.map((x) => x.concluidas), [10, 10]);
});

test("Adoção do Cliente: aguardando antes do uso, 19/50 = 38% em 16/Out e 41/50 = 82% em 30/Out (+44 p.p.)", () => {
  assert.equal(adocao("2026-09-21").estado, "aguardando");
  assert.equal(adocao("2026-10-01").estado, "aguardando");
  const meio = adocao("2026-10-10");
  assert.equal(meio.estado, "medindo");
  const m1 = adocao("2026-10-16");
  assert.ok(m1.estado === "medido");
  assert.deepEqual([m1.atual.num, m1.atual.den, m1.atual.valor, m1.variacaoPontos], [19, 50, 38, null]);
  assert.deepEqual([m1.atual.inicio, m1.atual.fim], ["2026-10-03", "2026-10-16"]);
  const m2 = adocao("2026-10-30");
  assert.ok(m2.estado === "medido");
  assert.deepEqual([m2.atual.num, m2.atual.den, m2.atual.valor, m2.variacaoPontos], [41, 50, 82, 44]);
  assert.deepEqual([m2.atual.inicio, m2.atual.fim], ["2026-10-17", "2026-10-30"]);
});

test("a história da adoção: treinamento em 13/Out, e-mail do João às 16h42, resposta do Bruno em 14/Out às 09h12", () => {
  assert.equal(ETAPAS.find((e) => e.id === "b-8")!.realizado, "2026-10-02");
  assert.equal(ETAPAS.find((e) => e.id === "b-9")!.realizado, "2026-10-13");
  assert.deepEqual(EMAILS_ADOCAO.map((e) => e.quando), ["2026-10-13T16:42", "2026-10-14T09:12"]);
  assert.equal(EMAILS_ADOCAO[0].assunto, "Utilização do sistema pelo time");
  const joao = observamos(historia("impacto_a_tempo", {}, PASSO_ADOCAO)).adocao!;
  assert.match(joao, /por iniciativa própria/);
  // Nenhum texto atribui o aumento ao comunicado.
  const tudo = tudoDoJoao(historia("impacto_a_tempo", {}, PASSO_DECISAO)) + tudoDaGestao(historia("impacto_a_tempo", {}, PASSO_LIDERANCA));
  assert.ok(!/(graças a|por causa d|devido a)[^.]{0,40}(comunicado|e-mail do João|iniciativa)/i.test(tudo));
  assert.match(tudo, /não quanto do aumento se deve/);
});

/* ------------------------------------------------------------------ */
/* 4. Cliente A: o que o registro muda                                 */
/* ------------------------------------------------------------------ */

test("a regra em código deriva a conclusão dos fatos extraídos", () => {
  assert.equal(derivarConclusao(analise()), "impacto_a_tempo");
  assert.equal(derivarConclusao(analise({ momento_base: "inferido_do_texto" })), "impacto_sem_data");
  assert.equal(derivarConclusao(analise({ momento: "indeterminado", momento_base: "sem_indicacao" })), "impacto_sem_data");
  assert.equal(derivarConclusao(analise({ mostra_impacto: false })), "so_prazo");
  assert.equal(derivarConclusao(analise({ momento: "depois_do_prazo" })), "fora_do_prazo");
  assert.equal(derivarConclusao(analise({ assunto: "outro_cliente_ou_projeto" })), "outro_cliente");
  assert.equal(derivarConclusao(analise({ assunto: "outro_assunto" })), "sem_relacao");
  assert.equal(derivarConclusao(analise({ legivel: false })), "ilegivel");
});

test("se o modelo e a regra divergem, vale a conclusão mais conservadora", () => {
  assert.deepEqual(conciliar(analise({ momento: "depois_do_prazo", conclusao: "impacto_a_tempo" })), { conclusao: "fora_do_prazo", divergiu: true });
  assert.deepEqual(conciliar(analise({ conclusao: "so_prazo" })), { conclusao: "so_prazo", divergiu: true });
  assert.deepEqual(conciliar(analise()), { conclusao: "impacto_a_tempo", divergiu: false });
});

test("a leitura do Cliente A é a mais forte entre os registros; registros sem relação não mudam nada", () => {
  let s = inicio();
  assert.equal(leituraCasoA(noPasso(s, PASSO_CLIENTE_A)), "inicial");
  s = comEvidencia(s, "outro_cliente");
  assert.equal(leituraCasoA(s), "inicial");
  s = comEvidencia(s, "fora_do_prazo");
  assert.equal(leituraCasoA(s), "inicial");
  s = comEvidencia(s, "so_prazo");
  assert.equal(leituraCasoA(s), "so_prazo");
  s = comEvidencia(s, "impacto_a_tempo");
  assert.equal(leituraCasoA(s), "impacto_a_tempo");
  s = comEvidencia(s, "so_prazo");
  assert.equal(leituraCasoA(s), "impacto_a_tempo", "um registro mais fraco não rebaixa a leitura");
  assert.equal(leituraDepois("inicial", "impacto_sem_data"), "impacto_sem_data");
  assert.equal(leituraDepois("impacto_a_tempo", "fora_do_prazo"), "impacto_a_tempo");
});

test("com o aviso confirmado, a conclusão, a dica e o resumo para a Maria são os textos pedidos", () => {
  const s = comEvidencia(inicio(), "impacto_a_tempo");
  const f = feedbackClienteA(leituraCasoA(s));
  assert.equal(f.titulo, "Você avisou o cliente antes do prazo.");
  assert.equal(f.texto, "O registro mostra que você explicou ao André o que dependia da planilha antes de quinta-feira, às 12h. A comunicação aconteceu fora do e-mail do projeto.");
  assert.equal(TESTE_CONTINUA, "O teste continua registrado com dois dias úteis de atraso.");
  assert.equal(observamos(s).prazos, "O teste do Cliente A aconteceu dois dias úteis depois do previsto. Você havia comunicado as consequências do atraso antes do prazo, por um canal fora do e-mail do projeto.");
  assert.equal(dicas(s).prazos?.texto, "Se combinar um prazo ou uma entrega por telefone ou por outro canal, formalize o que foi acordado por e-mail.");
  assert.equal(
    resumoParaMaria(fatosClienteA(s)),
    "Teste do Cliente A realizado dois dias úteis depois do previsto. Há evidência de que João avisou o cliente antes do prazo, porém fora do e-mail. João recebeu a orientação de formalizar as comunicações relevantes com clientes por e-mail.",
  );
  assert.equal(ROTULO_DO_REGISTRO, "Registro apresentado pelo colaborador.");
});

test("o registro muda a leitura da comunicação, nunca o resultado do projeto", () => {
  for (const c of ["impacto_a_tempo", "impacto_sem_data", "so_prazo", "fora_do_prazo", "outro_cliente", "sem_relacao", "ilegivel"] as Conclusao[]) {
    const s = noPasso(comEvidencia(inicio(), c), PASSO_EQUIPE);
    const p = prazos(hojeDe(s));
    assert.deepEqual([p.porCliente.a!.num, p.porCliente.a!.den], [9, 10], c);
    assert.match(resumoParaMaria(fatosClienteA(s)), /^Teste do Cliente A realizado dois dias úteis depois do previsto\./);
  }
});

test("sem registro, o texto não afirma que o aviso não existiu; sem data, não afirma que foi antes do prazo", () => {
  const inicial = fatosDaLeitura("inicial");
  assert.equal(inicial.avisoAntesDoPrazo, "nao_confirmado");
  assert.equal(inicial.origemDoRegistro, null);
  assert.match(resumoParaMaria(inicial), /o que não permite concluir que ele não aconteceu/);
  assert.match(feedbackClienteA("inicial").texto, /Isso não quer dizer que você não avisou antes/);
  const semData = fatosDaLeitura("impacto_sem_data");
  assert.equal(semData.avisoAntesDoPrazo, "sem_data");
  assert.match(resumoParaMaria(semData), /não é possível afirmar que foi antes do prazo/);
  assert.match(fatosParaModelo(inicial), /causa_do_atraso: não estabelecida/);
});

test("a pergunta do agente traz o primeiro e-mail com o texto pedido", () => {
  assert.equal(PERGUNTA_CLIENTE_A.emails[0], "1º e-mail (segunda-feira, 24/Ago, 09h10): e-mail com o prazo para envio dos dados do cliente (27/Ago, às 12h) mencionado de forma clara.");
  assert.deepEqual(EMAILS_CLIENTE_A.map((e) => e.quando), ["2026-08-24T09:10", "2026-08-26T15:20", "2026-08-27T14:05"]);
});

test("privacidade: nada do conteúdo do registro do João chega à Maria ou à liderança", () => {
  for (const c of ["impacto_a_tempo", "impacto_sem_data", "so_prazo", "fora_do_prazo"] as Conclusao[]) {
    for (const passo of [PASSO_EQUIPE, PASSO_DECISAO, PASSO_LIDERANCA]) {
      const texto = tudoDaGestao(noPasso(comEnvio(comEvidencia(inicio(), c)), passo));
      assert.ok(!texto.includes("TRECHO-PRIVADO"), `${c} no passo ${passo}`);
      assert.ok(!texto.includes("TRANSCRICAO-PRIVADA"));
      assert.ok(!/whatsapp/i.test(texto));
    }
  }
});

/* ------------------------------------------------------------------ */
/* 5. Cliente B: só o conteúdo do e-mail conta                         */
/* ------------------------------------------------------------------ */

test("o envio registra só assunto, texto, hora e fatos: não existe campo para a origem do texto", () => {
  const s = comEnvio(noPasso(inicio(), PASSO_CLIENTE_B));
  assert.deepEqual(Object.keys(s.rascunho.enviado!).sort(), ["assunto", "corpo", "em", "fatos"]);
  assert.deepEqual(Object.keys(sessaoInicial().rascunho).sort(), ["assunto", "corpo", "dispensada", "enviado", "revisao", "salvo"]);
  assert.deepEqual(Object.keys(fatos()).sort(), ["data_citada", "impacto", "pedido", "prazo"]);
});

test("escrever sozinho, aceitar a sugestão ou editar a sugestão: mesmo conteúdo, mesma avaliação em todas as telas", () => {
  const bom = fatos({ data_citada: "quinta, 17/Set, às 12h" });
  const manual = { assunto: "Planilha", corpo: "Bruno, preciso da planilha até quinta, 17/Set, às 12h. A Engenharia importa na sexta, 18/Set, e o teste é na segunda, 21/Set. João", em: 1, fatos: bom };
  const aceita = { assunto: "Planilha", corpo: SUGESTAO_CLIENTE_B, em: 2, fatos: bom };
  const editada = { assunto: "Planilha", corpo: SUGESTAO_CLIENTE_B.replace("Obrigado.", "Muito obrigado!"), em: 3, fatos: bom };
  for (const passo of [PASSO_CLIENTE_B, PASSO_ADOCAO, PASSO_DECISAO, PASSO_LIDERANCA]) {
    const visoes = [manual, aceita, editada].map((env) => {
      const s = noPasso(comEnvio(comEvidencia(inicio(), "impacto_a_tempo"), env), passo);
      return {
        situacao: situacaoClienteB(s),
        joao: [observamos(s), dicas(s), emailAoBruno(s, "joao")],
        maria: [relatorioMaria(s), equipe(s), recomendacao(s)],
        lideranca: [lideranca(s), medidasPiloto(s)],
        base: baseDaDecisao(s),
      };
    });
    assert.deepEqual(visoes[0], visoes[1], `passo ${passo}: escrito pelo João x sugestão aceita`);
    assert.deepEqual(visoes[1], visoes[2], `passo ${passo}: sugestão aceita x sugestão editada`);
    assert.equal(visoes[0].situacao, "aplicado");
  }
  const s = noPasso(comEnvio(comEvidencia(inicio(), "impacto_a_tempo"), aceita), PASSO_DECISAO);
  assert.equal(recomendacao(s).nivel, "pontual");
  assert.equal(medidasPiloto(s).find((m) => m.id === "aplicacao")!.nesteCaso.split(":")[0], "Aprendizado aplicado");
});

test("os quatro rótulos da avaliação são os pedidos, e nenhum fala de apoio", () => {
  assert.deepEqual(ROTULO_APRENDIZADO, {
    aplicado: "Aprendizado aplicado",
    parcial: "Aprendizado parcialmente aplicado",
    oportunidade: "Oportunidade de desenvolvimento ainda presente",
    sem_envio: "Evidência insuficiente",
  });
});

test("classificação pelo conteúdo: prazo errado ou dependência ausente é oportunidade; falta de data ou pedido vago é parcial", () => {
  assert.equal(classificarEnvio(fatos()), "aplicado");
  assert.equal(classificarEnvio(fatos({ prazo: "ausente" })), "parcial");
  assert.equal(classificarEnvio(fatos({ pedido: "vago" })), "parcial");
  assert.equal(classificarEnvio(fatos({ prazo: "incorreto" })), "oportunidade");
  assert.equal(classificarEnvio(fatos({ impacto: "ausente" })), "oportunidade");
  assert.equal(classificarEnvio(fatos({ prazo: "ausente", impacto: "ausente" })), "oportunidade");
});

test("e-mail adequado: reconhecimento, resultado do projeto à parte e dica sobre a Engenharia", () => {
  const s = comEnvio(comEvidencia(inicio(), "impacto_a_tempo"));
  const depois = noPasso(s, PASSO_CLIENTE_B);
  assert.equal(momento(depois), 3);
  assert.equal(observamos(depois).prazos, "Você comunicou ao Bruno o prazo e o que dependia do recebimento da planilha. O teste do Cliente B aconteceu na data combinada.");
  assert.equal(dicas(depois).prazos?.texto, "Antes de confirmar o próximo cronograma, consulte a Engenharia sobre outras implantações previstas para o mesmo período.");
  // Nenhuma tela diz que o e-mail fez o prazo ser cumprido.
  const tudo = tudoDoJoao(depois) + tudoDaGestao(depois);
  assert.ok(!/(graças|por causa|devido)[^.]{0,30}e-mail/i.test(tudo));
  assert.match(tudoDaGestao(depois), /Os registros não mostram se o e-mail teve relação com o prazo cumprido\./);
});

test("e-mail inadequado: a oportunidade vem do que faltou no conteúdo, com a dica pedida, e o resultado do projeto não muda", () => {
  const s = noPasso(comEnvio(comEvidencia(inicio(), "impacto_a_tempo"), { fatos: fatos({ impacto: "ausente" }) }), PASSO_CLIENTE_B);
  assert.equal(situacaoClienteB(s), "oportunidade");
  assert.equal(dicas(s).prazos?.texto, "Na próxima solicitação, explique também quais atividades dependem do recebimento dos dados e o que pode acontecer se o prazo não for cumprido.");
  assert.match(observamos(s).prazos!, /^O teste do Cliente B aconteceu na data combinada\. No seu e-mail ao Bruno, faltou explicar o que dependia do recebimento da planilha\.$/);
  const p = prazos(hojeDe(noPasso(s, PASSO_DECISAO)));
  assert.deepEqual([p.porCliente.b!.num, p.porCliente.b!.den], [10, 10], "o Cliente B cumpre as dez etapas, qualquer que seja o e-mail");
  const errado = noPasso(comEnvio(inicio(), { fatos: fatos({ prazo: "incorreto", data_citada: "sexta, 18/Set, às 16h" }) }), PASSO_CLIENTE_B);
  assert.match(emailAoBruno(errado, "joao")!, /o prazo citado \(“sexta, 18\/Set, às 16h”\) é diferente do cronograma, que diz quinta, 17\/Set, às 12h/);
  assert.equal(dicas(errado).prazos?.regra, "conferir_data");
  assert.equal(dicas(noPasso(comEnvio(inicio(), { fatos: fatos({ prazo: "ausente" }) }), PASSO_CLIENTE_B)).prazos?.regra, "data_limite");
  assert.equal(dicas(noPasso(comEnvio(inicio(), { fatos: fatos({ pedido: "vago" }) }), PASSO_CLIENTE_B)).prazos?.regra, "pedido_claro");
});

test("as mensagens do evento do Cliente B são as pedidas", () => {
  assert.equal(
    CONVERSA.clienteB.prazo,
    "João, no Cliente B, o prazo para recebimento da planilha de fornecedores vence na quinta, 17/Set, às 12h. A Engenharia reservou a sexta, 18/Set, para importar os dados, e o teste está marcado para segunda, 21/Set.",
  );
  assert.equal(CONVERSA.clienteB.enviado, "E-mail enviado. O registro foi atualizado.");
  assert.match(SUGESTAO_CLIENTE_B, /até quinta, 17\/Set, às 12h/);
});

test("o painel do evento 1 traz o foco pedido", () => {
  assert.equal(
    focoJoao(inicio()).texto,
    "A planilha de fornecedores do Cliente A precisa chegar até quinta, 27/Ago, às 12h. A Engenharia reservou a sexta, 28/Ago, para importar os fornecedores, e o teste com Compras do Cliente A está marcado para segunda, 31/Ago.",
  );
});

/* ------------------------------------------------------------------ */
/* 6. O João não vê referências de senioridade nem recomendações       */
/* ------------------------------------------------------------------ */

test("nenhum texto do João fala de senioridade, referência, autonomia recomendada ou de evitar o agente", () => {
  const cenarios = [
    ...PASSOS.map((_, i) => historia("impacto_a_tempo", {}, i)),
    ...PASSOS.map((_, i) => historia("so_prazo", { impacto: "ausente" }, i)),
    ...PASSOS.map((_, i) => historia(null, null, i)),
  ];
  for (const s of cenarios) {
    const texto = tudoDoJoao(s);
    assert.ok(!/\b(pleno|sênior|senior|júnior|junior|senioridade|referência de)\b/i.test(texto), `passo ${s.passo}: senioridade`);
    assert.ok(!/recomenda(ção|do|r)/i.test(texto), `passo ${s.passo}: recomendação de gestão`);
    assert.ok(!/(sem|antes de) (consultar|usar|pedir ajuda a?o?) ?o? agente|sozinho|por conta própria/i.test(texto), `passo ${s.passo}: uso do agente`);
  }
});

test("dicas: nenhuma antes do feedback, nenhuma de evento futuro, e a da adoção só a partir da primeira medição", () => {
  assert.deepEqual(dicas(inicio()), {});
  assert.deepEqual(dicas(noPasso(inicio(), PASSO_CLIENTE_A)), {}, "antes de o João responder ao agente, não há dica");
  const completa = decidir(historia("impacto_a_tempo", {}, PASSO_DECISAO), "pontual");
  assert.deepEqual(dicas(noPasso(completa, 0)), {}, "voltar ao evento 1 não traz dicas de eventos posteriores");
  assert.equal(dicas(noPasso(completa, PASSO_EQUIPE)).prazos?.regra, "formalizar");
  assert.equal(dicas(noPasso(completa, PASSO_EQUIPE)).adocao, undefined);
  assert.equal(dicas(noPasso(completa, PASSO_ADOCAO)).adocao?.texto, "Que tal incluir no cronograma uma confirmação de que o cliente comunicou oficialmente o início da utilização do sistema aos colaboradores?");
  assert.equal(dicas(noPasso(comEvidencia(inicio(), "so_prazo"), PASSO_EQUIPE)).prazos?.regra, "primeiro_email");
});

/* ------------------------------------------------------------------ */
/* 7. A história não vaza para trás                                    */
/* ------------------------------------------------------------------ */

test("voltar no roteiro esconde o que ainda não aconteceu naquela data", () => {
  const completa = decidir(historia("impacto_a_tempo", {}, PASSO_DECISAO), "pontual");
  const noInicio = noPasso(completa, 0);
  assert.equal(leituraCasoA(noInicio), "inicial");
  assert.equal(situacaoClienteB(noInicio), "pendente");
  assert.equal(decisaoVigente(noInicio), null);
  assert.ok(!/Cliente B aconteceu|38%|82%|dois dias úteis/.test(tudoDoJoao(noInicio) + tudoDaGestao(noInicio)));
  const naEquipe = noPasso(completa, PASSO_EQUIPE);
  assert.equal(situacaoClienteB(naEquipe), "pendente");
  assert.ok(!/Bruno|38%|82%/.test(JSON.stringify([observamos(naEquipe), dicas(naEquipe), relatorioMaria(naEquipe), equipe(naEquipe)])));
  assert.equal(adocao(hojeDe(noPasso(completa, PASSO_CLIENTE_B))).estado, "aguardando");
});

test("enquanto o agente confere os registros com o João, a Maria vê a situação de 21/Ago e o aviso da quinzena aberta", () => {
  const s = comEvidencia(inicio(), "impacto_a_tempo");
  assert.equal(momento(s), 0);
  assert.equal(hojeMaria(s), "2026-08-21");
  const v = equipe(s);
  assert.equal(v.quinzenaAberta, true);
  assert.equal(v.joao.categoria, "sem_intervencao");
  assert.ok(!/dois dias úteis/.test(tudoDaGestao(s)));
  assert.equal(
    QUINZENA_ABERTA,
    "A quinzena ainda está aberta. O agente está conferindo com o João os registros de um evento desta semana e só traz o resumo a você quando ela fecha. O que ele anexar muda o que você vai ler.",
  );
});

test("travas da demonstração: anexar um registro no Cliente A e simular o envio no Cliente B", () => {
  assert.equal(travaDoPasso(inicio()), null);
  assert.match(travaDoPasso(noPasso(inicio(), PASSO_CLIENTE_A))!, /anexe um registro/);
  assert.equal(travaDoPasso(comEvidencia(inicio(), "fora_do_prazo")), null);
  assert.match(travaDoPasso(noPasso(inicio(), PASSO_CLIENTE_B))!, /simule o envio/);
  assert.equal(travaDoPasso(comEnvio(noPasso(inicio(), PASSO_CLIENTE_B))), null);
  assert.equal(podeAnexar(noPasso(inicio(), PASSO_CLIENTE_A)), true);
  assert.equal(podeAnexar(noPasso(inicio(), PASSO_EQUIPE)), false);
  assert.equal(podeEscrever(noPasso(inicio(), PASSO_CLIENTE_B)), true);
  assert.equal(podeEscrever(comEnvio(noPasso(inicio(), PASSO_CLIENTE_B))), false);
});

/* ------------------------------------------------------------------ */
/* 8. A Maria: equipe de 10, resumo e decisão                          */
/* ------------------------------------------------------------------ */

test("a equipe da Maria tem 10 pessoas em todos os eventos: o João e outros 9, sem nomes", () => {
  for (const i of PASSOS.keys()) {
    for (const s of [historia("impacto_a_tempo", {}, i), historia(null, null, i), historia("so_prazo", { impacto: "ausente" }, i)]) {
      const v = equipe(s);
      assert.equal(v.pessoas, 10);
      assert.equal(v.demais, 9);
      assert.equal(v.totais.decisao + v.totais.acompanhamento + v.totais.sem_intervencao, 10, `passo ${i}`);
      assert.equal(v.joao.nome, "João");
    }
  }
  assert.equal(SEM_INTERVENCAO, "Nenhuma intervenção necessária neste momento.");
});

test("evento 3: o resumo do João depende do registro; com o aviso confirmado, nenhuma intervenção", () => {
  const confirmado = equipe(noPasso(comEvidencia(inicio(), "impacto_a_tempo"), PASSO_EQUIPE));
  assert.equal(confirmado.joao.categoria, "sem_intervencao");
  assert.match(confirmado.joao.situacao, /Há evidência de que João avisou o cliente antes do prazo, porém fora do e-mail\./);
  assert.equal(relatorioMaria(noPasso(comEvidencia(inicio(), "impacto_a_tempo"), PASSO_EQUIPE)).registroDoColaborador, true);
  const semRegistro = noPasso(comEvidencia(inicio(), "fora_do_prazo"), PASSO_EQUIPE);
  assert.equal(equipe(semRegistro).joao.categoria, "acompanhamento");
  assert.equal(relatorioMaria(semRegistro).registroDoColaborador, false);
  assert.equal(relatorioMaria(semRegistro).temDecisao, false);
});

test("evento 6: 10 colaboradores, 1 decisão pendente, 9 sem necessidade de intervenção imediata", () => {
  const s = historia("impacto_a_tempo", {}, PASSO_DECISAO);
  const v = equipe(s);
  assert.deepEqual(v.totais, { decisao: 1, acompanhamento: 0, sem_intervencao: 9 });
  assert.equal(v.joao.situacao, "Demonstrou evolução na comunicação com o cliente e iniciativa durante a implantação do Cliente B.");
  assert.equal(v.joao.acao, "Avaliar autonomia na próxima implantação");
  const r = recomendacao(s);
  assert.equal(r.nivel, "pontual");
  assert.equal(r.texto, "Ampliar a autonomia do João na próxima implantação, com acompanhamento pontual da Maria.");
  assert.deepEqual(
    r.porQue.map((x) => x.texto),
    [
      "Concluiu as 10 etapas do Cliente B dentro do prazo.",
      "Comunicou corretamente o prazo e as dependências do projeto, aplicando o aprendizado do Cliente A.",
      "Identificou uma possível barreira à adoção durante o treinamento presencial e tomou a iniciativa de investigá-la com o cliente.",
      "A utilização passou de 38% para 82% na medição seguinte, superando a meta de 75%.",
    ],
  );
  assert.match(r.atencao[0], /^Os resultados refletem duas implantações\./);
  assert.deepEqual(ORDEM_NIVEIS, ["pontual", "cronograma", "conjunta", "manter"]);
  assert.equal(relatorioMaria(s).temDecisao, true);
});

test("a recomendação muda com o conteúdo do e-mail, não com a forma como ele foi escrito", () => {
  const nivel = (f: Partial<FatosEmail> | null) => recomendacao(historia("impacto_a_tempo", f, PASSO_DECISAO)).nivel;
  assert.equal(nivel({}), "pontual");
  assert.equal(nivel({ prazo: "ausente" }), "cronograma");
  assert.equal(nivel({ pedido: "vago" }), "cronograma");
  assert.equal(nivel({ impacto: "ausente" }), "conjunta");
  assert.equal(nivel({ prazo: "incorreto" }), "conjunta");
  assert.equal(nivel(null), "manter");
  const semEnvio = recomendacao(historia("impacto_a_tempo", null, PASSO_DECISAO));
  assert.match(semEnvio.texto, /As evidências sobre esse ponto ainda são insuficientes\./);
  const oportunidade = recomendacao(historia("impacto_a_tempo", { impacto: "ausente" }, PASSO_DECISAO));
  assert.ok(oportunidade.atencao.some((t) => /Um único e-mail não define o desempenho do João/.test(t)));
  // Evidência incerta no Cliente A aparece como ponto de atenção, sem virar acusação.
  const semData = recomendacao(historia("impacto_sem_data", {}, PASSO_DECISAO));
  assert.ok(semData.atencao.some((t) => /não tem data comprovada/.test(t)));
  const semRegistro = recomendacao(historia("fora_do_prazo", {}, PASSO_DECISAO));
  assert.ok(semRegistro.atencao.some((t) => /Isso não permite concluir que o aviso não aconteceu/.test(t)));
});

test("a decisão é da Maria: registrar muda o que o João e a liderança veem; mudar as evidências pede reconfirmação", () => {
  const base = historia("impacto_a_tempo", {}, PASSO_DECISAO);
  assert.equal(decisaoVigente(base), null);
  assert.equal(lideranca(base).autonomiasDecididas, 0);
  for (const n of ORDEM_NIVEIS) {
    const s = decidir(base, n);
    assert.equal(decisaoVigente(s)?.escolha, n);
    const e = efeitosDaDecisao(s)!;
    assert.equal(e.paraJoao, NIVEIS[n].paraJoao);
    assert.equal(focoJoao(s).texto, NIVEIS[n].paraJoao);
    assert.equal(lideranca(s).autonomiasDecididas, n === "manter" ? 0 : 1);
    assert.equal(equipe(s).joao.categoria, "acompanhamento");
    assert.equal(equipe(s).totais.decisao, 0);
  }
  // A Maria pode discordar da recomendação.
  assert.equal(decisaoVigente(decidir(base, "manter"))?.escolha, "manter");
  // Decisão tomada e, depois, evidência alterada: a decisão antiga deixa de valer.
  const decidida = decidir(base, "pontual");
  const alterada: Sessao = { ...decidida, rascunho: { ...decidida.rascunho, enviado: { ...decidida.rascunho.enviado!, fatos: fatos({ impacto: "ausente" }) } } };
  assert.equal(decisaoVigente(alterada), null);
  assert.equal(decisaoDesatualizada(alterada), true);
  assert.equal(efeitosDaDecisao(alterada), null);
  assert.equal(equipe(alterada).joao.acao, "Reconfirmar a decisão de autonomia");
  assert.equal(recomendacao(alterada).nivel, "conjunta");
  // Antes da semana 12, a decisão não aparece.
  assert.equal(decisaoVigente(noPasso(decidida, PASSO_ADOCAO)), null);
});

/* ------------------------------------------------------------------ */
/* 9. Liderança                                                        */
/* ------------------------------------------------------------------ */

test("liderança: a linha da Maria é a mesma visão da equipe, e os totais fecham", () => {
  for (const s of [historia("impacto_a_tempo", {}, PASSO_LIDERANCA), decidir(historia("impacto_a_tempo", {}, PASSO_LIDERANCA), "pontual"), historia(null, null, PASSO_LIDERANCA)]) {
    const v = lideranca(s);
    const maria = v.equipes[0];
    const e = equipe(s);
    assert.equal(maria.gestor, "Maria");
    assert.deepEqual([maria.pessoas, maria.decisao, maria.acompanhamento, maria.semIntervencao], [10, e.totais.decisao, e.totais.acompanhamento, e.totais.sem_intervencao]);
    for (const t of v.equipes) assert.equal(t.decisao + t.acompanhamento + t.semIntervencao, t.pessoas, t.gestor);
    assert.equal(v.total.pessoas, 44);
    assert.equal(v.total.decisao + v.total.acompanhamento + v.total.semIntervencao, 44);
    for (const k of ["decisao", "acompanhamento", "semIntervencao", "autonomia", "desenvolvimento", "semEvidencia"] as const) {
      assert.equal(v.total[k], v.equipes.reduce((n, t) => n + t[k], 0), k);
    }
  }
});

test("liderança: 10 de 14 aplicaram o feedback quando o e-mail do João foi adequado; o caso dele entra pelo conteúdo", () => {
  const bom = lideranca(historia("impacto_a_tempo", {}, PASSO_LIDERANCA)).aplicacao;
  assert.deepEqual(bom, { aplicaram: 10, aindaApresentam: 2, semEvidencia: 2, total: 14 });
  const parcial = lideranca(historia("impacto_a_tempo", { prazo: "ausente" }, PASSO_LIDERANCA)).aplicacao;
  assert.deepEqual(parcial, { aplicaram: 10, aindaApresentam: 2, semEvidencia: 2, total: 14 });
  const inadequado = lideranca(historia("impacto_a_tempo", { impacto: "ausente" }, PASSO_LIDERANCA)).aplicacao;
  assert.deepEqual(inadequado, { aplicaram: 9, aindaApresentam: 3, semEvidencia: 2, total: 14 });
  const semEnvio = lideranca(historia("impacto_a_tempo", null, PASSO_LIDERANCA)).aplicacao;
  assert.deepEqual(semEnvio, { aplicaram: 9, aindaApresentam: 2, semEvidencia: 3, total: 14 });
});

test("liderança: 8 dos 12 atrasos aguardavam a Engenharia; são projetos, não pessoas, e o texto não afirma causa", () => {
  assert.equal(ATRASOS.length, 12);
  assert.equal(ATRASOS.filter((a) => a.aguardavaEngenharia).length, 8);
  assert.equal(ATRASOS[0].cliente, "Cliente A");
  assert.equal(ATRASOS[0].diasUteis, 2);
  assert.equal(new Set(ATRASOS.map((a) => a.cliente)).size, 12);
  assert.equal(PROPOSTA.padrao, "Em 8 dos últimos 12 atrasos de implantação, os projetos aguardavam a importação de dados pela Engenharia.");
  assert.match(PROPOSTA.ressalva, /não uma causa comprovada/);
  const v = lideranca(historia("impacto_a_tempo", {}, PASSO_LIDERANCA));
  assert.deepEqual(v.atrasos, { total: 12, aguardavamEngenharia: 8 });
});

test("as cinco medidas do piloto continuam, e a de aplicação do feedback usa os rótulos novos", () => {
  const ids = medidasPiloto(historia("impacto_a_tempo", {}, PASSO_LIDERANCA)).map((m) => m.id);
  assert.deepEqual(ids, ["tempo-feedback", "percepcao", "tempo-gestores", "aplicacao", "autonomia"]);
  const rotulo = (f: Partial<FatosEmail> | null) => medidasPiloto(historia("impacto_a_tempo", f, PASSO_LIDERANCA)).find((m) => m.id === "aplicacao")!.nesteCaso.split(":")[0];
  assert.equal(rotulo({}), ROTULO_APRENDIZADO.aplicado);
  assert.equal(rotulo({ prazo: "ausente" }), ROTULO_APRENDIZADO.parcial);
  assert.equal(rotulo({ impacto: "ausente" }), ROTULO_APRENDIZADO.oportunidade);
  assert.equal(rotulo(null), ROTULO_APRENDIZADO.sem_envio);
  assert.match(medidasPiloto(inicio())[0].nesteCaso, /^1 dia útil entre o teste do Cliente A \(02\/Set\) e a conversa com o agente \(03\/Set\)\.$/);
});

/* ------------------------------------------------------------------ */
/* 10. IA: validação do texto do modelo e respostas gravadas           */
/* ------------------------------------------------------------------ */

test("a validação retira do texto do modelo frases sobre o Cliente A, vereditos sobre a leitura e atribuições de causa", () => {
  assert.equal(semClienteA("O prazo está correto. No Cliente A isso atrasou o teste. Pode enviar."), "O prazo está correto. Pode enviar.");
  assert.equal(semClienteA("O André não recebeu o aviso. O texto está claro."), "O texto está claro.");
  assert.equal(semClienteA("Peça ao cliente a planilha até quinta, 17/Set, às 12h."), "Peça ao cliente a planilha até quinta, 17/Set, às 12h.", "“ao cliente a planilha” não é o Cliente A");
  assert.equal(semClienteA("Vale para o Cliente B. Quinta, 17/Set, às 12h."), "Vale para o Cliente B. Quinta, 17/Set, às 12h.");
  assert.equal(semVeredito("A mensagem cita o prazo. Com isso, a leitura do caso muda."), "A mensagem cita o prazo.");
  assert.equal(semVeredito("O teste atrasou por causa da falta de aviso. A mensagem tem data."), "A mensagem tem data.");
  const a = validarAnalise(analise({ comprova: "Mostra o aviso. Mantenho a leitura anterior.", nao_comprova: "Não mostra quem leu.", momento_detalhe: "Data visível: terça-feira, 25/Ago." }));
  assert.equal(a.ajustada, true);
  assert.equal(a.analise.comprova, "Mostra o aviso.");
  assert.equal(a.analise.momento_detalhe, "Data visível: terça-feira, 25/Ago.");
});

test("a revisão validada não introduz o Cliente A em um e-mail para o Cliente B", () => {
  const r = {
    ...REVISAO_GRAVADA,
    pronto_para_enviar: false,
    resumo: "No Cliente A faltou esse aviso.",
    email_proposto: "Bruno, envie a planilha até quinta, 17/Set, às 12h. No Cliente A, o atraso veio daí.",
    mudancas: [{ o_que: "Incluí o prazo.", por_que: "No Cliente A, o André não sabia.", fonte: "cronograma_planilha" as const }],
  };
  const v = validarRevisao(r, "Bruno, envie a planilha.");
  assert.equal(v.ajustada, true);
  assert.ok(!/Cliente A|André/.test(JSON.stringify(v.revisao)));
  assert.equal(v.revisao.email_proposto, "Bruno, envie a planilha até quinta, 17/Set, às 12h.");
  assert.equal(v.revisao.mudancas[0].por_que, "O cronograma do Cliente B marca o envio da planilha para quinta, 17/Set, às 12h.");
});

test("as respostas gravadas cabem no formato pedido ao modelo e passam pelas mesmas regras", () => {
  assert.ok(EsquemaEvidencia.safeParse(ANALISE_GRAVADA).success);
  assert.ok(EsquemaRevisao.safeParse(REVISAO_GRAVADA).success);
  const e = evidenciaGravada();
  assert.equal(e.conclusao, "impacto_a_tempo");
  assert.equal(e.divergiu, false);
  assert.equal(derivarConclusao(ANALISE_GRAVADA), "impacto_a_tempo");
  assert.ok(WHATSAPP_EXEMPLO.texto.includes(ANALISE_GRAVADA.trecho), "o trecho citado está na mensagem de exemplo");
  assert.ok(ANALISE_GRAVADA.transcricao.includes(WHATSAPP_EXEMPLO.texto));
  const r = revisaoGravada();
  assert.equal(r.pronto_para_enviar, true);
  assert.equal(r.email_proposto, SUGESTAO_CLIENTE_B);
  assert.equal(classificarEnvio(r.original), "aplicado");
  assert.equal(valeRevisaoGravada(`  ${SUGESTAO_CLIENTE_B}\n`), true);
  assert.equal(valeRevisaoGravada(SUGESTAO_CLIENTE_B.replace("12h", "16h")), false, "texto editado não recebe a revisão gravada");
});

test("as instruções do modelo usam os nomes novos, pedem o formato de data e proíbem comentar a origem do rascunho", () => {
  const prompts = readFileSync("lib/ai/prompts.ts", "utf8");
  assert.match(prompts, /\$\{EMPRESA\}/);
  assert.match(prompts, /Cliente A/);
  assert.match(prompts, /Cliente B/);
  assert.match(prompts, /DD\/Mmm/);
  assert.match(prompts, /17\/Set/);
  assert.ok(/origem|como o (texto|rascunho) foi (escrito|produzido)/i.test(prompts), "regra sobre a origem do rascunho");
  assert.ok(!/"mensagem"|\bmensagem:/.test(readFileSync("lib/ai/esquemas.ts", "utf8")), "o campo de mensagem livre do modelo foi removido");
});

test("a IA fica inativa por padrão e só liga com IA_MODO=ativa", () => {
  const estado = readFileSync("lib/ai/estado.ts", "utf8");
  assert.match(estado, /MODO_PADRAO[^=]*=\s*"inativa"/);
  assert.match(estado, /process\.env\.IA_MODO \|\| MODO_PADRAO/);
});

/* ------------------------------------------------------------------ */
/* 11. Utilitários                                                     */
/* ------------------------------------------------------------------ */

test("comparação entre o rascunho e a proposta marca só o que mudou", () => {
  const partes = diferencas("envie até sexta", "envie até quinta, 17/Set");
  assert.ok(partes.some((p) => p.tipo === "igual" && p.texto.includes("envie até")));
  assert.ok(partes.some((p) => p.tipo === "entra" && p.texto.includes("quinta")));
  assert.equal(diferencas("igual", "igual").every((p) => p.tipo === "igual"), true);
});

test("prévia de um e-mail anexado mostra o corpo, sem os cabeçalhos técnicos", async () => {
  const { previaDoTexto } = await import("../lib/arquivo");
  const eml = readFileSync("public/exemplos/email-so-prazo.eml", "utf8");
  const previa = previaDoTexto(eml);
  assert.match(previa, /^André, só reforçando/);
  assert.doesNotMatch(previa, /MIME-Version|=\?UTF-8|Content-Type|From:/);
  assert.equal(previaDoTexto("  Oi, André.\n\nPreciso da planilha.  "), "Oi, André.\n\nPreciso da planilha.");
  const longo = previaDoTexto("palavra ".repeat(100));
  assert.ok(longo.length <= 321 && longo.endsWith("…"));
});
