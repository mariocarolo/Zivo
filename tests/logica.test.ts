import assert from "node:assert/strict";
import { test } from "node:test";
import { conciliar, derivarConclusao, type AnaliseEvidencia, type Conclusao, type FatosEmail, type LeituraAurora, type RespostaEvidencia, type RevisaoEmail } from "../lib/ai/tipos";
import { EsquemaEvidencia, EsquemaRevisao } from "../lib/ai/esquemas";
import { semAurora, semVeredito, validarAnalise, validarRevisao } from "../lib/ai/validacao";
import { diasUteisEntre, hora, pct } from "../lib/datas";
import { NIVEIS, efeitosDaDecisao, recomendacao } from "../lib/delegacao";
import { dicas } from "../lib/dicas";
import { diferencas } from "../lib/diferencas";
import { equipe } from "../lib/equipe";
import { auroraEmUmaFrase, auroraParaBossa, fatosAurora, fatosDaLeitura, fatosParaModelo, resumoParaMaria } from "../lib/fatos";
import { ANALISE_GRAVADA, REVISAO_GRAVADA, evidenciaGravada, revisaoGravada, valeRevisaoGravada } from "../lib/gravadas";
import { aceite, adocao, prazos } from "../lib/kpi";
import { ATRASOS, PROPOSTA, lideranca } from "../lib/lideranca";
import { EMAILS_AURORA, KPIS, PLANILHAS, SUGESTAO_BOSSA, WHATSAPP_EXEMPLO } from "../lib/records";
import {
  PASSOS,
  PASSO_ADOCAO,
  PASSO_AURORA,
  PASSO_BOSSA,
  PASSO_DECISAO,
  PASSO_EQUIPE,
  PASSO_LIDERANCA,
  baseDaDecisao,
  classificarPonto,
  decisaoDesatualizada,
  decisaoVigente,
  hojeDe,
  leituraAurora,
  leituraDepois,
  momento,
  partiuDaSugestao,
  sessaoInicial,
  situacaoBossa,
  travaDoPasso,
  type Envio,
  type NivelDelegacao,
  type Sessao,
} from "../lib/sessao";
import { feedbackAurora, focoJoao, hojeMaria, medidasPiloto, observacoes, observamos, projetos, relatorioMaria } from "../lib/textos";

const SEMANA_2 = "2026-08-21";
const SEMANA_4 = "2026-09-04";
const SEMANA_12 = "2026-10-30";

const analise = (parcial: Partial<AnaliseEvidencia>): AnaliseEvidencia => ({
  legivel: true,
  tipo_registro: "captura_de_conversa",
  transcricao: "",
  assunto: "planilha_fornecedores_aurora",
  trecho: "Sem ela, não conseguimos cadastrar os fornecedores na sexta",
  mostra_prazo: true,
  mostra_impacto: true,
  momento: "antes_do_prazo",
  momento_base: "data_visivel",
  momento_detalhe: "",
  comprova: "",
  nao_comprova: "",
  conclusao: "impacto_a_tempo",
  mensagem: "",
  ...parcial,
});

const comEvidencia = (s: Sessao, c: Conclusao): Sessao => {
  const a = analise({ conclusao: c, trecho: "TRECHO-PRIVADO-DO-WHATSAPP", transcricao: "TRANSCRICAO-PRIVADA" });
  const resposta: RespostaEvidencia = { analise: a, conclusao: c, divergiu: false, trechoConfere: null, modelo: "teste", ms: 1 };
  const base = { ...s, passo: Math.max(s.passo, PASSO_AURORA) };
  return { ...base, evidencias: [...s.evidencias, { id: `e${s.evidencias.length}`, nome: "x.png", tipo: "imagem", origem: "upload", em: 0, gravada: false, antes: leituraAurora(base), resposta }] };
};

const fatos = (f: Partial<FatosEmail> = {}): FatosEmail => ({ prazo: "correto", data_citada: "", impacto: "presente", pedido: "claro", ...f });

const comEnvio = (s: Sessao, env: Partial<Envio>): Sessao => ({
  ...s,
  rascunho: { ...s.rascunho, enviado: { assunto: "a", corpo: "c", em: 0, fatos: fatos(), caminho: "original", ponto: "independente", ...env } },
});

const noPasso = (s: Sessao, passo: number): Sessao => ({ ...s, passo });
const inicio = (): Sessao => ({ ...sessaoInicial(), intro: false });
const decidir = (s: Sessao, escolha: NivelDelegacao | "nao_delegar"): Sessao => ({ ...s, decisao: { escolha, base: baseDaDecisao(s), em: 0 } });

/** Todo texto que a Maria e a liderança podem ler em uma sessão, no evento em que ela está. */
const tudoDaGestao = (s: Sessao) =>
  JSON.stringify([
    relatorioMaria(s),
    equipe(s),
    observacoes(s, "maria"),
    ...(s.passo >= PASSO_DECISAO ? [recomendacao(s), efeitosDaDecisao(s)] : []),
    ...(s.passo >= PASSO_LIDERANCA ? [lideranca(s), medidasPiloto(s)] : []),
  ]);
/** Todo texto que o João pode ler no painel. */
const tudoDoJoao = (s: Sessao) => JSON.stringify([observamos(s), dicas(s), focoJoao(s), projetos(s), observacoes(s, "joao")]);

/* ------------------------------------------------------------------ */
/* Estrutura: três capítulos, sete eventos                             */
/* ------------------------------------------------------------------ */

test("sete eventos em três capítulos, em ordem, com as datas da história", () => {
  assert.deepEqual(PASSOS.map((p) => p.id), ["inicio", "aurora", "equipe", "bossa", "adocao", "decisao", "lideranca"]);
  assert.deepEqual(PASSOS.map((p) => p.capitulo), [1, 1, 1, 2, 2, 3, 3]);
  const s = inicio();
  const datas = PASSOS.map((_, i) => hojeDe(noPasso(s, i)));
  assert.deepEqual(datas, ["2026-08-21", "2026-09-04", "2026-09-04", "2026-09-14", "2026-10-16", "2026-10-30", "2026-10-30"]);
  // Na Bossa, a data anda de 14/09 para 21/09 quando o e-mail é enviado.
  assert.equal(hojeDe(comEnvio(noPasso(s, PASSO_BOSSA), {})), "2026-09-21");
  assert.equal(sessaoInicial().intro, true);
});

test("semana 2: indicadores calculados dos registros até 21/08, sem nada do futuro", () => {
  const p = prazos(SEMANA_2);
  assert.deepEqual([p.num, p.den], [2, 2]);
  const a = aceite(SEMANA_2);
  assert.deepEqual([a.num, a.den], [1, 1]);
  assert.equal(adocao(SEMANA_2).estado, "aguardando");
  const s = inicio();
  assert.equal(momento(s), -1);
  const textos = tudoDoJoao(s) + tudoDaGestao(s);
  for (const proibido of ["dois dias úteis", "02/09", "remarca", "19 de 50", "41 de 50", "convenção", "segunda turma", "Bruno enviou", "fila"]) {
    assert.ok(!textos.includes(proibido), `vazou "${proibido}" na semana 2`);
  }
  // O painel já mostra por que a planilha importa, sem revelar o que vai acontecer.
  assert.match(focoJoao(s).texto, /planilha de fornecedores do André.*quinta, 27\/08, às 12h.*sexta, 28\/08.*segunda, 31\/08/);
  assert.deepEqual(dicas(s), {}, "sem evidência, não há dica");
  assert.equal(projetos(s)[1].situacao, "Começa em 08/09.");
});

test("semana 4: 3 de 4 marcos (75%), 2 de 3 entregas (66,7%), adoção aguardando", () => {
  const p = prazos(SEMANA_4);
  assert.deepEqual([p.num, p.den], [3, 4]);
  assert.equal(pct(p.num, p.den), "75%");
  const a = aceite(SEMANA_4);
  assert.deepEqual([a.num, a.den], [2, 3]);
  assert.equal(pct(a.num, a.den), "66,7%");
  assert.equal(adocao(SEMANA_4).estado, "aguardando");
});

test("semana 12: 7 de 8 (87,5%), 5 de 6 (83,3%), 19/50 = 38% e 41/50 = 82%, +44 p.p.", () => {
  const p = prazos(SEMANA_12);
  assert.deepEqual([p.num, p.den], [7, 8]);
  assert.equal(pct(p.num, p.den), "87,5%");
  assert.deepEqual([p.porCliente.aurora?.num, p.porCliente.aurora?.den, p.porCliente.bossa?.num, p.porCliente.bossa?.den], [3, 4, 4, 4]);
  const a = aceite(SEMANA_12);
  assert.deepEqual([a.num, a.den], [5, 6]);
  assert.equal(pct(a.num, a.den), "83,3%");
  const u = adocao(SEMANA_12);
  assert.equal(u.estado, "medido");
  if (u.estado !== "medido") return;
  assert.deepEqual(u.janelas.map((j) => [j.num, j.den, j.valor]), [
    [19, 50, 38],
    [41, 50, 82],
  ]);
  assert.equal(u.variacaoPontos, 44);
});

test("datas da Aurora: prazo quinta 12h, e-mail 3 depois do prazo, teste dois dias úteis depois", () => {
  const p = PLANILHAS.aurora;
  assert.ok(EMAILS_AURORA[0].quando < p.prazo && EMAILS_AURORA[1].quando < p.prazo);
  assert.ok(EMAILS_AURORA[2].quando > p.prazo);
  assert.equal(diasUteisEntre(p.testeCombinado, p.testeRealizado), 2);
});

/* ------------------------------------------------------------------ */
/* Evidência da Aurora                                                 */
/* ------------------------------------------------------------------ */

test("regra da evidência: a conclusão vem dos fatos extraídos", () => {
  assert.equal(derivarConclusao(analise({})), "impacto_a_tempo");
  assert.equal(derivarConclusao(analise({ momento: "indeterminado", momento_base: "sem_indicacao" })), "impacto_sem_data");
  assert.equal(derivarConclusao(analise({ momento_base: "inferido_do_texto" })), "impacto_sem_data");
  assert.equal(derivarConclusao(analise({ mostra_impacto: false })), "so_prazo");
  assert.equal(derivarConclusao(analise({ momento: "depois_do_prazo" })), "fora_do_prazo");
  assert.equal(derivarConclusao(analise({ assunto: "outro_cliente_ou_projeto" })), "outro_cliente");
  assert.equal(derivarConclusao(analise({ assunto: "outro_assunto" })), "sem_relacao");
  assert.equal(derivarConclusao(analise({ legivel: false })), "ilegivel");
});

test("se o modelo conclui mais do que os fatos sustentam, vale a leitura conservadora", () => {
  const r = conciliar(analise({ momento: "indeterminado", momento_base: "sem_indicacao", conclusao: "impacto_a_tempo" }));
  assert.deepEqual(r, { conclusao: "impacto_sem_data", divergiu: true });
  const r2 = conciliar(analise({ conclusao: "fora_do_prazo" }));
  assert.deepEqual(r2, { conclusao: "fora_do_prazo", divergiu: true });
});

test("evidência completa, parcial e sem relação mudam (ou não) a leitura; a Aurora segue 3 de 4", () => {
  const base = noPasso(inicio(), PASSO_AURORA);
  assert.equal(leituraAurora(base), "inicial");
  assert.equal(leituraAurora(comEvidencia(base, "impacto_a_tempo")), "impacto_a_tempo");
  assert.equal(leituraAurora(comEvidencia(base, "so_prazo")), "so_prazo");
  for (const c of ["outro_cliente", "fora_do_prazo", "sem_relacao", "ilegivel"] as Conclusao[]) {
    assert.equal(leituraAurora(comEvidencia(base, c)), "inicial", c);
    assert.equal(leituraDepois("so_prazo", c), "so_prazo");
  }
  // Um registro mais fraco depois de um mais forte não rebaixa a leitura, e um irrelevante preserva a evidência válida.
  assert.equal(leituraAurora(comEvidencia(comEvidencia(base, "impacto_a_tempo"), "so_prazo")), "impacto_a_tempo");
  assert.equal(leituraAurora(comEvidencia(comEvidencia(base, "impacto_a_tempo"), "outro_cliente")), "impacto_a_tempo");
  for (const s of [base, comEvidencia(base, "impacto_a_tempo"), comEvidencia(base, "outro_cliente")]) {
    const l = relatorioMaria(noPasso(s, PASSO_EQUIPE)).linhas[0];
    assert.equal(l.resultado, "3 de 4");
    assert.equal(l.percentual, "75%");
  }
});

/* ------------------------------------------------------------------ */
/* Fatos da Aurora em um só lugar, e a contradição entre eventos        */
/* ------------------------------------------------------------------ */

const LEITURAS: LeituraAurora[] = ["inicial", "so_prazo", "impacto_sem_data", "impacto_a_tempo"];
/** Frases que afirmam ou sugerem que a falta de aviso causou o atraso, ou que o aviso não existiu. */
const CAUSAL = /falta (de|dessa|desse|da) (aviso|explicação|comunicação)[^.]*atras|atras[^.]*(por causa|porque|devido)|não veio de falta|só soube|não avisou\b(?! antes: quer dizer)/i;

test("os fatos da Aurora separam: sem registro, fora do canal oficial, e causa não estabelecida", () => {
  for (const l of LEITURAS) {
    const f = fatosDaLeitura(l);
    assert.equal(f.causalidadeEstabelecida, false);
    assert.equal(f.explicacaoNoEmailDoProjetoAntesDoPrazo, false);
    assert.match(fatosParaModelo(f), /causa_do_atraso: não estabelecida/);
    for (const texto of [auroraParaBossa(f), auroraEmUmaFrase(f), resumoParaMaria(f), feedbackAurora(l).texto]) {
      assert.ok(!CAUSAL.test(texto), `${l}: afirmação causal em "${texto}"`);
    }
  }
  assert.equal(fatosDaLeitura("impacto_a_tempo").avisoAntesDoPrazo, "confirmado");
  assert.equal(fatosDaLeitura("impacto_sem_data").avisoAntesDoPrazo, "sem_data");
  assert.equal(fatosDaLeitura("so_prazo").avisoAntesDoPrazo, "nao_confirmado");
  assert.equal(fatosDaLeitura("inicial").avisoAntesDoPrazo, "nao_confirmado");
  // Sem registro não é o mesmo que "não aconteceu".
  assert.match(fatosParaModelo(fatosDaLeitura("inicial")), /não significa que o aviso não aconteceu/);
  assert.match(resumoParaMaria(fatosDaLeitura("inicial")), /não permite concluir que ele não aconteceu/);
  assert.match(feedbackAurora("inicial").texto, /Isso não quer dizer que você não avisou antes/);
});

test("regressão: WhatsApp de terça aceito na Aurora, e-mail só com prazo na Bossa, nenhuma frase contradiz a evidência", () => {
  // 1. O registro de terça é aceito: o aviso antes do prazo fica confirmado.
  let s = comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo");
  s = noPasso(s, PASSO_BOSSA);
  const f = fatosAurora(s);
  assert.equal(f.avisoAntesDoPrazo, "confirmado");

  // 2. O que o João lê sobre a Aurora ao chegar na Bossa reconhece o aviso e não atribui causa.
  assert.equal(
    auroraParaBossa(f),
    "Na Aurora, você explicou antecipadamente as consequências do atraso, por um canal fora do e-mail do projeto. Na Bossa, vale deixar essa dependência registrada desde o primeiro e-mail do projeto.",
  );

  // 3. O modelo devolve, para o e-mail "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/09, às 16h? Obrigado, João.",
  //    exatamente a frase que apareceu em produção. A validação em código a retira antes de chegar à tela.
  const rascunho = "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/09, às 16h? Obrigado, João.";
  const fraseDoErro = "O teste de 21/09 depende dos fornecedores já importados, e na Aurora a falta dessa explicação antes do prazo atrasou o teste.";
  const doModelo: RevisaoEmail = {
    pronto_para_enviar: false,
    resumo: `O prazo do rascunho não bate com o cronograma. ${fraseDoErro}`,
    email_proposto: "Bruno, tudo bem? Pode mandar a planilha de fornecedores até quinta, 17/09, às 12h? A Engenharia reservou a sexta, 18/09, para importar, e o teste é na segunda, 21/09. Obrigado, João.",
    mudancas: [
      { o_que: "Prazo corrigido para quinta, 17/09, às 12h.", por_que: "O cronograma marca o envio para quinta ao meio-dia.", fonte: "cronograma_planilha" },
      { o_que: "Explicação do que depende do prazo.", por_que: fraseDoErro, fonte: "cronograma_teste" },
    ],
    tom: { tem_observacao: false, trecho: "", leitura_possivel: "", alternativa: "" },
    original: fatos({ prazo: "incorreto", data_citada: "sexta, 18/09, às 16h", impacto: "ausente" }),
    proposto: fatos(),
  };
  const { revisao, ajustada } = validarRevisao(doModelo, rascunho);
  assert.equal(ajustada, true);
  const visivel = JSON.stringify([revisao.resumo, revisao.mudancas, revisao.tom, revisao.email_proposto]);
  assert.ok(!/aurora/i.test(visivel), "nenhuma frase do modelo sobre a Aurora chega ao João");
  assert.ok(!visivel.includes("atrasou o teste"));
  // A mudança continua explicada, agora só com o cronograma da Bossa.
  assert.equal(revisao.mudancas[1].por_que, "O teste com Compras da Bossa está marcado para segunda, 21/09.");
  assert.equal(revisao.mudancas[0].por_que, "O cronograma marca o envio para quinta ao meio-dia.");
  assert.equal(revisao.email_proposto, doModelo.email_proposto);
  // Os fatos extraídos não são tocados pela validação.
  assert.deepEqual(revisao.original, doModelo.original);

  // 4. Depois do envio, o que o agente e a Maria leem continua coerente com a evidência aceita.
  s = comEnvio(s, { corpo: rascunho, ponto: "ausente", fatos: fatos({ prazo: "incorreto", data_citada: "sexta, 18/09, às 16h", impacto: "ausente" }) });
  for (const passo of [PASSO_BOSSA, PASSO_ADOCAO, PASSO_DECISAO, PASSO_LIDERANCA]) {
    const x = noPasso(s, passo);
    const textos = tudoDoJoao(x) + tudoDaGestao(x) + auroraEmUmaFrase(fatosAurora(x));
    assert.ok(!CAUSAL.test(textos), `afirmação causal no evento ${passo}`);
    assert.ok(!/não foi possível confirmar/.test(auroraEmUmaFrase(fatosAurora(x))), "a evidência aceita continua valendo");
  }
  assert.match(resumoParaMaria(fatosAurora(noPasso(s, PASSO_DECISAO))), /antes do prazo/);
});

test("validação: frases do modelo sobre a Aurora, sobre a leitura do caso ou sobre a causa do atraso são retiradas", () => {
  assert.equal(semAurora("O prazo está certo. Na Aurora faltou explicar isso. Envie hoje."), "O prazo está certo. Envie hoje.");
  assert.equal(semAurora("O André só soube depois. O texto pede a planilha até quinta, 17/09, às 12h."), "O texto pede a planilha até quinta, 17/09, às 12h.");
  assert.equal(semAurora("O teste atrasou por causa do e-mail."), "");
  assert.equal(semVeredito("Li a captura de 25/08. Minha leitura fica como estava. O aviso ficou fora do e-mail do projeto."), "Li a captura de 25/08. O aviso ficou fora do e-mail do projeto.");
  assert.equal(semVeredito("Isso comprova o aviso, então a minha leitura muda nesse ponto. A data aparece."), "A data aparece.");
  assert.equal(semVeredito("O teste foi remarcado porque a planilha chegou tarde. A data aparece."), "A data aparece.");
  // Falar da leitura do arquivo não é falar da leitura do caso.
  const ilegivel = "Não consegui fazer a leitura do anexo: a imagem está borrada. Envie uma captura em que o texto apareça.";
  assert.equal(semVeredito(ilegivel), ilegivel);
  // Texto sem esses assuntos passa intacto, com datas e horas.
  const limpo = "O e-mail pede a planilha até quinta, 17/09, às 12h. A Engenharia reservou a sexta, 18/09.";
  assert.equal(semAurora(limpo), limpo);
  assert.equal(semVeredito(limpo), limpo);
  // No caso "só o prazo", o modelo dizia "minha leitura fica como estava" enquanto a regra registra mudança parcial.
  const { analise: a, ajustada } = validarAnalise(analise({ conclusao: "so_prazo", mensagem: "O e-mail reforça o prazo de quinta ao meio-dia. Ele não explica o impacto, então minha leitura fica como estava." }));
  assert.equal(ajustada, true);
  assert.equal(a.mensagem, "O e-mail reforça o prazo de quinta ao meio-dia.");
  // Se o próprio João citou a Aurora no rascunho, a proposta pode manter; se não citou, não pode introduzir.
  const base: RevisaoEmail = { ...REVISAO_GRAVADA, pronto_para_enviar: false, email_proposto: "Bruno, envie a planilha até quinta. Na Aurora isso atrasou." };
  assert.equal(validarRevisao(base, "Bruno, envie a planilha.").revisao.email_proposto, "Bruno, envie a planilha até quinta.");
  assert.equal(validarRevisao(base, "Bruno, na Aurora deu problema.").revisao.email_proposto, base.email_proposto);
});

/* ------------------------------------------------------------------ */
/* Privacidade: o que chega à Maria e à liderança                      */
/* ------------------------------------------------------------------ */

test("a Maria e a liderança recebem um resumo, nunca a citação nem a transcrição do registro pessoal", () => {
  const s = comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo"), { ponto: "independente" });
  for (const passo of [PASSO_EQUIPE, PASSO_BOSSA, PASSO_ADOCAO, PASSO_DECISAO, PASSO_LIDERANCA]) {
    const texto = tudoDaGestao(noPasso(s, passo));
    for (const privado of ["TRECHO-PRIVADO", "TRANSCRICAO-PRIVADA", "WhatsApp", WHATSAPP_EXEMPLO.texto.slice(0, 30)]) {
      assert.ok(!texto.includes(privado), `"${privado}" chegou à gestão no evento ${passo}`);
    }
  }
  assert.equal(
    resumoParaMaria(fatosAurora(noPasso(s, PASSO_EQUIPE))),
    "João apresentou evidência de que comunicou ao cliente, antes do prazo, as consequências de um eventual atraso. A comunicação ocorreu fora do canal oficial do projeto.",
  );
  const rel = relatorioMaria(noPasso(s, PASSO_EQUIPE));
  assert.ok(rel.incertezas.some((t) => /não verificado nos sistemas da empresa/.test(t) && /não tem como autenticar/.test(t)));
  // Enquanto o agente ainda confere os registros com o João, a Maria vê a situação de 21/08.
  assert.equal(hojeMaria(noPasso(s, PASSO_AURORA)), "2026-08-21");
  assert.ok(!tudoDaGestao(noPasso(s, PASSO_AURORA)).includes("dois dias úteis"));
});

test("o João pode sinalizar a interpretação como incorreta; a Maria vê a discordância e a decisão pede reconfirmação", () => {
  const base = comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "so_prazo"), { ponto: "independente" });
  const contestada: Sessao = { ...base, contestada: true };
  assert.match(resumoParaMaria(fatosAurora(noPasso(contestada, PASSO_EQUIPE))), /João sinalizou que discorda desta interpretação/);
  assert.ok(!/discorda/.test(resumoParaMaria(fatosAurora(noPasso(base, PASSO_EQUIPE)))));
  // A sinalização não muda a leitura sozinha.
  assert.equal(leituraAurora(noPasso(contestada, PASSO_EQUIPE)), "so_prazo");
  assert.ok(recomendacao(noPasso(contestada, PASSO_DECISAO)).incertezas.some((t) => /discorda/.test(t)));
  assert.notEqual(baseDaDecisao(base), baseDaDecisao(contestada));
});

/* ------------------------------------------------------------------ */
/* O que o João vê: sem critérios por senioridade                      */
/* ------------------------------------------------------------------ */

test("nenhuma tela do João traz referência por senioridade, em nenhum momento nem cenário", () => {
  const cenarios: Sessao[] = [];
  for (const c of ["impacto_a_tempo", "so_prazo", "outro_cliente"] as Conclusao[]) {
    for (const ponto of ["independente", "com_apoio", "sugerido", "ausente"] as const) {
      const s = comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), c), { ponto, fatos: fatos({ impacto: ponto === "ausente" ? "ausente" : "presente" }) });
      for (let passo = 0; passo < PASSOS.length; passo++) cenarios.push(noPasso(s, passo), decidir(noPasso(s, passo), "autonomia"), decidir(noPasso(s, passo), "nao_delegar"));
    }
  }
  const comportamentos = Object.values(KPIS).flatMap((k) => Object.values(k.comportamentos));
  for (const s of cenarios) {
    const texto = tudoDoJoao(s);
    for (const proibido of ["Júnior", "júnior", "Sênior", "sênior", "referência de", "Referência", "90%", "85%", "95%", "80%", "seu nível", "senioridade", ...comportamentos]) {
      assert.ok(!texto.includes(proibido), `"${proibido}" apareceu para o João no evento ${s.passo}`);
    }
    assert.ok(!/\bpleno\b/.test(texto), "o nível só aparece no nome do cargo, que não está nestes textos");
  }
  // A meta acordada com a Bossa é um alvo do projeto e continua visível; o relatório da Maria guarda as referências internas.
  assert.equal(KPIS.adocao.metas.pleno, 75);
  assert.match(relatorioMaria(noPasso(cenarios[0], PASSO_DECISAO)).linhas[0].amostra ?? "", /90%/);
});

/* ------------------------------------------------------------------ */
/* Dicas: regras A a H                                                 */
/* ------------------------------------------------------------------ */

test("dicas são escolhidas por regra, só com o que já aconteceu", () => {
  const aurora = noPasso(inicio(), PASSO_AURORA);
  assert.equal(dicas(aurora).prazos?.regra, "B");
  assert.match(dicas(aurora).prazos!.base, /não foi possível confirmar/);
  assert.equal(dicas(comEvidencia(aurora, "impacto_a_tempo")).prazos?.regra, "A");
  assert.equal(dicas(comEvidencia(aurora, "so_prazo")).prazos?.regra, "B");
  assert.equal(dicas(comEvidencia(aurora, "impacto_sem_data")).prazos?.regra, "B");
  assert.equal(dicas(aurora).aceite, undefined);
  assert.equal(dicas(aurora).adocao, undefined);

  const naBossa = (ponto: Envio["ponto"]) => comEnvio(comEvidencia(aurora, "impacto_a_tempo"), { ponto });
  // O envio na Bossa não muda a dica de um evento anterior.
  assert.equal(dicas(noPasso(naBossa("independente"), PASSO_EQUIPE)).prazos?.regra, "A");
  assert.equal(dicas(noPasso(naBossa("independente"), PASSO_BOSSA)).prazos?.regra, "C");
  assert.equal(dicas(noPasso(naBossa("com_apoio"), PASSO_BOSSA)).prazos?.regra, "D");
  assert.equal(dicas(noPasso(naBossa("sugerido"), PASSO_BOSSA)).prazos?.regra, "D");
  assert.equal(dicas(noPasso(naBossa("ausente"), PASSO_BOSSA)).prazos?.regra, "E");
  assert.equal(dicas(noPasso(naBossa("independente"), PASSO_BOSSA)).aceite, undefined);
  const fim = noPasso(naBossa("independente"), PASSO_ADOCAO);
  assert.equal(dicas(fim).aceite?.regra, "F");
  assert.equal(dicas(fim).adocao?.regra, "G");
  assert.match(dicas(fim).adocao!.texto, /time de Treinamento/);
});

/* ------------------------------------------------------------------ */
/* Bossa: envio, resultado e comportamento                             */
/* ------------------------------------------------------------------ */

test("envio: independente, com apoio, sugerido ou ausente", () => {
  assert.equal(classificarPonto(fatos(), fatos(), true), "independente");
  assert.equal(classificarPonto(fatos(), fatos({ impacto: "ausente" }), true), "com_apoio");
  assert.equal(classificarPonto(fatos({ impacto: "ausente" }), fatos({ impacto: "ausente" }), true), "ausente");
  assert.equal(classificarPonto(fatos(), null, false), "independente");
  assert.equal(classificarPonto(fatos(), null, true, true), "sugerido");
});

test("rascunho salvo sem envio não vira comportamento e não deixa avançar", () => {
  const s = noPasso(inicio(), PASSO_BOSSA);
  const comRascunho: Sessao = { ...s, rascunho: { ...s.rascunho, corpo: "Bruno, me manda a planilha.", salvo: "Bruno, me manda a planilha." } };
  assert.equal(situacaoBossa(comRascunho), "pendente");
  assert.ok(travaDoPasso(comRascunho), "sem envio simulado, a demonstração não avança");
  assert.equal(observacoes(comRascunho, "maria").some((o) => o.id === "bossa-planilha"), false);
});

test("o resultado da Bossa é o mesmo nos três envios; só o comportamento registrado muda", () => {
  const base = noPasso(inicio(), PASSO_BOSSA);
  const manteve = comEnvio(base, { caminho: "original", ponto: "ausente", fatos: fatos({ impacto: "ausente" }) });
  const aplicou = comEnvio(base, { caminho: "sugestao", ponto: "com_apoio" });
  const sozinho = comEnvio(base, { caminho: "original", ponto: "independente" });
  const texto = (s: Sessao) => observacoes(s, "maria").find((o) => o.id === "bossa-planilha")!.texto;
  assert.match(texto(manteve), /não explica o que dependia do prazo/);
  assert.match(texto(aplicou), /depois da revisão do agente/);
  assert.match(texto(sozinho), /sem sugestão do agente/);
  for (const s of [manteve, aplicou, sozinho]) {
    assert.equal(relatorioMaria(s).linhas[0].resultado, "6 de 7");
    assert.match(texto(s), /Os registros não mostram se foi por causa do e-mail/);
    const fim = noPasso(s, PASSO_DECISAO);
    assert.equal(relatorioMaria(fim).linhas[0].resultado, "7 de 8");
    assert.equal(relatorioMaria(fim).linhas[2].percentual, "82% (+44 p.p.)");
  }
  const medida = (s: Sessao) => medidasPiloto(noPasso(s, PASSO_DECISAO)).find((m) => m.id === "aplicacao")!.nesteCaso;
  assert.match(medida(manteve), /^Não aplicado/);
  assert.match(medida(aplicou), /^Aplicado com apoio da IA/);
  assert.match(medida(sozinho), /^Aplicado sem apoio/);
});

test("data errada no e-mail enviado aparece no registro com a data do cronograma", () => {
  const s = comEnvio(noPasso(inicio(), PASSO_BOSSA), { fatos: fatos({ prazo: "incorreto", data_citada: "sexta, 18/09" }) });
  const t = observacoes(s, "maria").find((o) => o.id === "bossa-planilha")!.texto;
  assert.match(t, /“sexta, 18\/09”/);
  assert.match(t, /quinta, 17\/09, às 12h/);
});

/* ------------------------------------------------------------------ */
/* Delegação condicional                                               */
/* ------------------------------------------------------------------ */

test("delegação: cenários A, B, C e D saem das evidências, com os textos combinados", () => {
  const fim = (env: Partial<Envio>) => noPasso(comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo"), env), PASSO_DECISAO);
  const a = recomendacao(fim({ ponto: "independente" }));
  assert.deepEqual([a.cenario, a.nivel], ["A", "autonomia"]);
  assert.equal(a.texto, "Delegar ao João a condução da reunião inicial com Compras e Financeiro do próximo cliente. Maria revisa o plano de implantação após a reunião.");
  for (const ponto of ["com_apoio", "sugerido"] as const) {
    const b = recomendacao(fim({ ponto }));
    assert.deepEqual([b.cenario, b.nivel], ["B", "pauta_previa"]);
    assert.equal(b.texto, "Delegar ao João a condução da reunião inicial, com uma revisão prévia da pauta e das principais dependências do projeto pela Maria.");
    assert.ok(b.porQue.some((p) => /Usar o apoio não é falha/.test(p.texto)));
  }
  const c = recomendacao(fim({ ponto: "ausente", fatos: fatos({ impacto: "ausente" }) }));
  assert.deepEqual([c.cenario, c.nivel], ["C", "conjunta"]);
  assert.equal(c.texto, "Propor que João conduza a reunião inicial em conjunto com Maria, assumindo a preparação e a apresentação das principais dependências do projeto.");
  assert.ok(c.incertezas.some((t) => /Um e-mail não define o desempenho/.test(t)));
  assert.ok(c.porQue.some((p) => /o resultado não diz nada sobre a comunicação/.test(p.texto)));
  // Evidência contraditória: explicou a dependência, mas com a data errada.
  const d = recomendacao(fim({ ponto: "independente", fatos: fatos({ prazo: "incorreto", data_citada: "sexta, 18/09" }) }));
  assert.deepEqual([d.cenario, d.nivel], ["D", "pauta_previa"]);
  assert.match(d.texto, /insuficientes ou contraditórias/);
  for (const r of [a, c, d]) assert.ok(r.seNaoDelegar.includes("Condição para reavaliar"));
  assert.equal(relatorioMaria(fim({ ponto: "independente" })).temDecisao, true);
  assert.equal(relatorioMaria(noPasso(fim({ ponto: "independente" }), PASSO_ADOCAO)).temDecisao, false);
});

test("a decisão da Maria muda o painel dela, o foco do João e o acompanhamento; recusar traz próximo passo", () => {
  const s = noPasso(comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo"), { ponto: "com_apoio" }), PASSO_DECISAO);
  assert.equal(efeitosDaDecisao(s), null);
  assert.equal(equipe(s).membros.find((m) => m.id === "joao")!.categoria, "decisao");
  assert.ok(!/Maria/.test(focoJoao(s).texto), "sem decisão confirmada, o João não vê a recomendação");

  const aceitou = decidir(s, "pauta_previa");
  assert.equal(efeitosDaDecisao(aceitou)!.paraJoao, NIVEIS.pauta_previa.paraJoao);
  assert.equal(focoJoao(aceitou).texto, NIVEIS.pauta_previa.paraJoao);
  assert.equal(equipe(aceitou).membros.find((m) => m.id === "joao")!.categoria, "acompanhamento");
  assert.equal(equipe(aceitou).totais.decisao, equipe(s).totais.decisao - 1);

  const ajustou = decidir(s, "conjunta");
  assert.equal(focoJoao(ajustou).texto, NIVEIS.conjunta.paraJoao);

  const recusou = decidir(s, "nao_delegar");
  assert.match(efeitosDaDecisao(recusou)!.acompanhamento, /Condição para reavaliar/);
  assert.match(focoJoao(recusou).texto, /decidiu não delegar/);
  // A decisão só existe na semana 12: voltar no roteiro não a mostra antes.
  assert.equal(decisaoVigente(noPasso(aceitou, PASSO_ADOCAO)), null);
});

test("voltar e mudar as evidências invalida a decisão até a Maria reconfirmar", () => {
  const s = noPasso(comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "so_prazo"), { ponto: "independente" }), PASSO_DECISAO);
  const decidida = decidir(s, "autonomia");
  assert.ok(decisaoVigente(decidida));
  assert.equal(decisaoDesatualizada(decidida), false);

  // Volta à Aurora e anexa um registro que muda a leitura.
  const comNovoRegistro = comEvidencia(decidida, "impacto_a_tempo");
  assert.equal(decisaoVigente(comNovoRegistro), null);
  assert.equal(decisaoDesatualizada(comNovoRegistro), true);
  assert.equal(efeitosDaDecisao(comNovoRegistro), null, "nada é comunicado ao João enquanto a decisão não é reconfirmada");
  assert.match(equipe(comNovoRegistro).membros.find((m) => m.id === "joao")!.acao, /Reconfirmar/);

  // Volta à Bossa e refaz o e-mail sem a explicação: a recomendação também muda.
  const refez = comEnvio(decidida, { ponto: "ausente", fatos: fatos({ impacto: "ausente" }) });
  assert.equal(decisaoDesatualizada(refez), true);
  assert.equal(recomendacao(refez).cenario, "C");

  // Um registro irrelevante não muda as evidências: a decisão continua valendo.
  assert.ok(decisaoVigente(comEvidencia(decidida, "outro_cliente")));
  assert.ok(decisaoVigente(decidir(comNovoRegistro, "autonomia")));
});

/* ------------------------------------------------------------------ */
/* Visão da equipe e da liderança                                      */
/* ------------------------------------------------------------------ */

test("visão da equipe: 12 pessoas, totais que fecham, e a semana 4 não escala um atraso isolado", () => {
  const base = noPasso(inicio(), PASSO_AURORA);
  for (const c of ["impacto_a_tempo", "so_prazo", "outro_cliente"] as Conclusao[]) {
    for (let passo = 0; passo < PASSOS.length; passo++) {
      const v = equipe(noPasso(comEnvio(comEvidencia(base, c), { ponto: "independente" }), passo));
      assert.equal(v.membros.length, 12);
      assert.equal(v.totais.decisao + v.totais.acompanhamento + v.totais.sem_intervencao, 12);
    }
  }
  const semRegistro = equipe(noPasso(comEvidencia(base, "outro_cliente"), PASSO_EQUIPE));
  const joaoSem = semRegistro.membros.find((m) => m.id === "joao")!;
  assert.equal(joaoSem.categoria, "acompanhamento");
  assert.match(joaoSem.situacao, /atraso isolado/);
  assert.equal(semRegistro.totais.decisao, 0);
  const comRegistro = equipe(noPasso(comEvidencia(base, "impacto_a_tempo"), PASSO_EQUIPE)).membros.find((m) => m.id === "joao")!;
  assert.equal(comRegistro.categoria, "sem_intervencao");
  // Semana 12: João, Ana e Pedro como no roteiro.
  const fim = equipe(noPasso(comEnvio(comEvidencia(base, "impacto_a_tempo"), { ponto: "independente" }), PASSO_DECISAO));
  assert.deepEqual(fim.totais, { decisao: 2, acompanhamento: 1, sem_intervencao: 9 });
  assert.equal(fim.membros.find((m) => m.id === "joao")!.acao, "Avaliar delegação");
  assert.equal(fim.membros.find((m) => m.id === "ana")!.acao, "Avaliar conversa de desenvolvimento");
  assert.equal(fim.membros.find((m) => m.id === "pedro")!.acao, "Acompanhar");
  // Enquanto a quinzena está aberta, a Maria vê 21/08.
  assert.equal(equipe(base).quinzenaAberta, true);
  assert.equal(equipe(base).totais.sem_intervencao, 12);
});

test("visão da liderança: os totais fecham com as equipes, com a visão da Maria e com os 12 atrasos", () => {
  const s = noPasso(comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo"), { ponto: "independente" }), PASSO_LIDERANCA);
  for (const x of [s, decidir(s, "autonomia"), decidir(s, "nao_delegar")]) {
    const v = lideranca(x);
    const e = equipe(x);
    const maria = v.equipes[0];
    assert.deepEqual([maria.decisao, maria.acompanhamento, maria.semIntervencao], [e.totais.decisao, e.totais.acompanhamento, e.totais.sem_intervencao]);
    for (const linha of [...v.equipes, v.total]) {
      assert.equal(linha.decisao + linha.acompanhamento + linha.semIntervencao, linha.pessoas);
      assert.equal(linha.delegacao + linha.desenvolvimento, linha.decisao);
      assert.ok(linha.semEvidencia <= linha.acompanhamento);
    }
    for (const k of ["pessoas", "decisao", "acompanhamento", "semIntervencao", "delegacao", "desenvolvimento", "semEvidencia"] as const) {
      assert.equal(v.total[k], v.equipes.reduce((n, l) => n + l[k], 0), k);
    }
    assert.equal(v.total.pessoas, 46);
    assert.equal(v.aplicacao.total, 14);
    assert.equal(v.aplicacao.semApoio + v.aplicacao.comApoio + v.aplicacao.naoAplicou + v.aplicacao.semEvidencia, 14);
  }
  assert.equal(lideranca(s).total.decisao, 5);
  assert.equal(lideranca(decidir(s, "autonomia")).total.decisao, 4);
  assert.equal(lideranca(decidir(s, "autonomia")).delegacoesDecididas, 1);
  // O padrão organizacional é sustentado pelo conjunto de dados, e não afirma causa.
  assert.equal(ATRASOS.length, 12);
  assert.equal(ATRASOS.filter((a) => a.aguardavaEngenharia).length, 8);
  assert.equal(new Set(ATRASOS.map((a) => a.cliente)).size, 12);
  assert.ok(ATRASOS.some((a) => a.cliente === "Aurora" && a.gestor === "Maria" && a.diasUteis === 2 && a.aguardavaEngenharia));
  assert.match(PROPOSTA.padrao, /^Em 8 dos últimos 12 atrasos/);
  assert.match(PROPOSTA.ressalva, /não uma causa comprovada/);
  assert.match(PROPOSTA.decisao, /decisão humana/);
});

test("piloto: cinco medidas em três objetivos, sem retorno financeiro inventado", () => {
  const m = medidasPiloto(noPasso(inicio(), PASSO_LIDERANCA));
  assert.deepEqual(m.map((x) => x.id), ["tempo-feedback", "percepcao", "tempo-gestores", "aplicacao", "delegacao"]);
  assert.equal(new Set(m.map((x) => x.objetivo)).size, 3);
  assert.match(m[0].nesteCaso, /^1 dia útil/);
  assert.match(m.find((x) => x.id === "aplicacao")!.oQue, /sem apoio, com apoio da IA, não aplicado ou sem evidência suficiente/);
  assert.match(m.find((x) => x.id === "tempo-gestores")!.oQue, /ler alertas e relatórios do agente/);
  for (const x of m) for (const campo of [x.oQue, x.porQue, x.comparacao, x.nesteCaso]) assert.ok(campo.length > 10 && !/R\$|ROI|retorno de/.test(campo));
});

/* ------------------------------------------------------------------ */
/* Formatos                                                            */
/* ------------------------------------------------------------------ */

test("horários no formato do enunciado: 09h10, 15h20, 14h05, 12h", () => {
  assert.deepEqual(EMAILS_AURORA.map((e) => hora(e.quando)), ["09h10", "15h20", "14h05"]);
  assert.equal(hora(PLANILHAS.aurora.prazo), "12h");
});

test("diferenças do e-mail: frase trocada sai inteira, frase ajustada mostra só as palavras", () => {
  const antes = "Bruno, preciso da planilha de fornecedores. É urgente.";
  const depois = "Bruno, preciso da planilha de fornecedores até quinta, 17/09, às 12h. A Engenharia reservou a sexta para importar.";
  const d = diferencas(antes, depois);
  assert.equal(d.filter((p) => p.tipo !== "entra").map((p) => p.texto).join(""), antes);
  assert.equal(d.filter((p) => p.tipo !== "sai").map((p) => p.texto).join(""), depois);
  assert.ok(d.some((p) => p.tipo === "sai" && p.texto.trim() === "É urgente."));
  assert.deepEqual(diferencas(antes, antes), [{ tipo: "igual", texto: antes }]);
  const d2 = diferencas("Oi, Bruno.\n\nPreciso da planilha até sexta.", "Oi, Bruno.\n\nPreciso da planilha até quinta.");
  assert.deepEqual(d2.filter((p) => p.tipo !== "igual"), [
    { tipo: "sai", texto: "sexta" },
    { tipo: "entra", texto: "quinta" },
  ]);
});

/* ------------------------------------------------------------------ */
/* IA inativa: respostas gravadas e resultado fixo                      */
/* ------------------------------------------------------------------ */

test("respostas gravadas seguem o formato pedido ao modelo e passam pela mesma regra e pela mesma validação", () => {
  assert.ok(EsquemaEvidencia.safeParse(ANALISE_GRAVADA).success);
  assert.ok(EsquemaRevisao.safeParse(REVISAO_GRAVADA).success);
  const r = evidenciaGravada();
  assert.deepEqual([r.conclusao, r.divergiu], ["impacto_a_tempo", false]);
  assert.ok(WHATSAPP_EXEMPLO.texto.includes(ANALISE_GRAVADA.trecho));
  assert.equal(r.ajustada, false, "a resposta gravada com as instruções atuais passa pela validação sem cortes");
  // A resposta gravada chega à tela sem veredito sobre a leitura e sem causa do atraso.
  assert.equal(semVeredito(r.analise.mensagem), r.analise.mensagem);
  assert.ok(!/minha leitura/i.test(r.analise.mensagem));
  assert.equal(REVISAO_GRAVADA.pronto_para_enviar, true);
  assert.equal(revisaoGravada().email_proposto, SUGESTAO_BOSSA);
  assert.deepEqual(revisaoGravada().mudancas, []);
  assert.ok(!/aurora/i.test(JSON.stringify(revisaoGravada())));
  assert.ok(valeRevisaoGravada(`  ${SUGESTAO_BOSSA}\n`));
  assert.equal(valeRevisaoGravada(SUGESTAO_BOSSA.replace("17/09", "18/09")), false);
});

test("o e-mail sugerido cita as datas do cronograma da Bossa", () => {
  assert.equal(sessaoInicial().rascunho.corpo, SUGESTAO_BOSSA);
  const p = PLANILHAS.bossa;
  assert.equal(p.prazo, "2026-09-17T12:00");
  for (const trecho of ["quinta, 17/09, às 12h", "sexta, 18/09", "segunda, 21/09"]) assert.ok(SUGESTAO_BOSSA.includes(trecho), trecho);
});

test("texto que parte da sugestão do agente não conta como escrito sem apoio", () => {
  assert.equal(partiuDaSugestao(SUGESTAO_BOSSA), true);
  assert.equal(partiuDaSugestao(`Oi, Bruno, tudo bem? ${SUGESTAO_BOSSA.slice(7)}`), true);
  assert.equal(partiuDaSugestao("Bruno, preciso da planilha de fornecedores até quinta, 17/09, ao meio-dia. Sem ela a Engenharia não importa na sexta e o teste de segunda atrasa."), false);
  assert.equal(partiuDaSugestao(""), false);
  assert.equal(classificarPonto(fatos({ impacto: "ausente" }), null, true, true), "ausente");
});

test("IA inativa: o exemplo gravado e o e-mail sugerido levam sempre ao mesmo resultado, até a liderança", () => {
  const roteiro = (): Sessao => {
    let s = noPasso(inicio(), PASSO_AURORA);
    assert.ok(travaDoPasso(s), "sem registro anexado, a demonstração não avança");
    s = { ...s, evidencias: [{ id: "g", nome: "whatsapp-terca.png", tipo: "imagem", origem: "exemplo", em: 0, gravada: true, antes: leituraAurora(s), resposta: evidenciaGravada() }] };
    assert.equal(travaDoPasso(s), null);
    s = noPasso(s, PASSO_BOSSA);
    assert.ok(travaDoPasso(s));
    const f = revisaoGravada().original;
    s = comEnvio(s, { corpo: SUGESTAO_BOSSA, caminho: "original", fatos: f, ponto: classificarPonto(f, null, true, partiuDaSugestao(SUGESTAO_BOSSA)) });
    assert.equal(travaDoPasso(s), null);
    s = noPasso(s, PASSO_DECISAO);
    return noPasso(decidir(s, recomendacao(s).nivel), PASSO_LIDERANCA);
  };
  const a = roteiro();
  const b = roteiro();
  assert.equal(leituraAurora(a), "impacto_a_tempo");
  assert.equal(situacaoBossa(a), "sugerido");
  assert.equal(tudoDaGestao(a) + tudoDoJoao(a), tudoDaGestao(b) + tudoDoJoao(b));
  assert.equal(recomendacao(a).cenario, "B");
  assert.equal(decisaoVigente(a)!.escolha, "pauta_previa");
  assert.equal(dicas(a).prazos?.regra, "D");
  assert.equal(relatorioMaria(a).linhas[0].resultado, "7 de 8");
});

test("voltar no roteiro não mostra antes o que só aconteceu depois", () => {
  const s = decidir(noPasso(comEnvio(comEvidencia(noPasso(inicio(), PASSO_AURORA), "impacto_a_tempo"), { ponto: "sugerido" }), PASSO_DECISAO), "pauta_previa");
  const naAurora = noPasso(s, PASSO_EQUIPE);
  assert.equal(situacaoBossa(naAurora), "pendente");
  assert.equal(observacoes(naAurora, "maria").some((o) => o.id === "bossa-planilha"), false);
  const noInicio = noPasso(s, 0);
  assert.equal(leituraAurora(noInicio), "inicial", "antes do evento da Aurora, nenhum registro existe");
  assert.ok(!(tudoDoJoao(noInicio) + tudoDaGestao(noInicio)).includes("Bossa, "));
  assert.equal(decisaoVigente(noPasso(s, PASSO_BOSSA)), null);
  const naBossa = tudoDoJoao(noPasso(s, PASSO_BOSSA));
  for (const futuro of ["19 de 50", "41 de 50", "convenção", "segunda turma"]) assert.ok(!naBossa.includes(futuro), futuro);
});
