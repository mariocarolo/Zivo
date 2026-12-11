import assert from "node:assert/strict";
import { test } from "node:test";
import { conciliar, derivarConclusao, type AnaliseEvidencia, type Conclusao, type FatosEmail, type RespostaEvidencia } from "../lib/ai/tipos";
import { diasUteisEntre, hora, pct } from "../lib/datas";
import { diferencas } from "../lib/diferencas";
import { aceite, adocao, prazos } from "../lib/kpi";
import { EMAILS_AURORA, PLANILHAS } from "../lib/records";
import { PASSOS, classificarPonto, leituraAurora, leituraDepois, sessaoInicial, situacaoBossa, type Envio, type Sessao } from "../lib/sessao";
import { decisao, entradasJoao, medidasPiloto, observacoes, quinzenasDisponiveis, relatorio } from "../lib/textos";

const SEMANA_4 = PASSOS[0].hoje;
const SEMANA_12 = PASSOS[6].hoje;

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
  const a = analise({ conclusao: c });
  const resposta: RespostaEvidencia = { analise: a, conclusao: c, divergiu: false, trechoConfere: null, modelo: "teste", ms: 1 };
  return { ...s, evidencias: [...s.evidencias, { id: `e${s.evidencias.length}`, nome: "x.png", tipo: "imagem", origem: "upload", em: 0, antes: leituraAurora(s), resposta }] };
};

const fatos = (f: Partial<FatosEmail> = {}): FatosEmail => ({ prazo: "correto", data_citada: "", impacto: "presente", pedido: "claro", ...f });

const comEnvio = (s: Sessao, env: Partial<Envio>): Sessao => ({
  ...s,
  rascunho: { ...s.rascunho, enviado: { assunto: "a", corpo: "c", em: 0, fatos: fatos(), caminho: "original", ponto: "independente", ...env } },
});

const noPasso = (s: Sessao, passo: number): Sessao => ({ ...s, passo });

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

test("com referência de 90%, um atraso só cabe a partir de 10 marcos", () => {
  assert.equal(prazos(SEMANA_12).minimoParaMeta, 10);
});

test("a semana 4 não conhece nada da Bossa nem da adoção", () => {
  const s = sessaoInicial();
  assert.ok(prazos(SEMANA_4).marcos.every((m) => m.cliente === "aurora"));
  assert.ok(aceite(SEMANA_4).entregas.every((e) => e.cliente === "aurora"));
  const textos = [...observacoes(s, "joao").map((o) => o.texto), ...Object.values(entradasJoao(s)), ...quinzenasDisponiveis(0).flatMap((q) => relatorio(q, s).linhas.map((l) => l.resultado + l.denominador))].join(" ");
  for (const proibido of ["19 de 50", "41 de 50", "38%", "82%", "convenção", "segunda turma", "Bruno enviou"]) {
    assert.ok(!textos.includes(proibido), `vazou "${proibido}" na semana 4`);
  }
  assert.ok(PASSOS.every((p, i) => i === 0 || p.hoje >= PASSOS[i - 1].hoje));
});

test("datas da Aurora: prazo quinta 12h, e-mail 3 depois do prazo, teste dois dias úteis depois", () => {
  const p = PLANILHAS.aurora;
  assert.ok(EMAILS_AURORA[0].quando < p.prazo && EMAILS_AURORA[1].quando < p.prazo);
  assert.ok(EMAILS_AURORA[2].quando > p.prazo);
  assert.equal(diasUteisEntre(p.testeCombinado, p.testeRealizado), 2);
});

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
  const base = sessaoInicial();
  assert.equal(leituraAurora(base), "inicial");
  assert.equal(leituraAurora(comEvidencia(base, "impacto_a_tempo")), "impacto_a_tempo");
  assert.equal(leituraAurora(comEvidencia(base, "so_prazo")), "so_prazo");
  for (const c of ["outro_cliente", "fora_do_prazo", "sem_relacao", "ilegivel"] as Conclusao[]) {
    assert.equal(leituraAurora(comEvidencia(base, c)), "inicial", c);
    assert.equal(leituraDepois("so_prazo", c), "so_prazo");
  }
  // Um registro mais fraco depois de um mais forte não rebaixa a leitura.
  assert.equal(leituraAurora(comEvidencia(comEvidencia(base, "impacto_a_tempo"), "so_prazo")), "impacto_a_tempo");
  const antes = observacoes(base, "maria").find((o) => o.id === "q2-prazos")!.texto;
  const depois = observacoes(comEvidencia(base, "impacto_a_tempo"), "maria").find((o) => o.id === "q2-prazos")!.texto;
  assert.notEqual(antes, depois);
  for (const s of [base, comEvidencia(base, "impacto_a_tempo"), comEvidencia(base, "outro_cliente")]) {
    const l = relatorio(2, noPasso(s, 1)).linhas[0];
    assert.equal(l.resultado, "3 de 4");
    assert.equal(l.percentual, "75%");
  }
});

test("envio: independente, com apoio ou ausente", () => {
  assert.equal(classificarPonto(fatos(), fatos(), true), "independente");
  assert.equal(classificarPonto(fatos(), fatos({ impacto: "ausente" }), true), "com_apoio");
  assert.equal(classificarPonto(fatos({ impacto: "ausente" }), fatos({ impacto: "ausente" }), true), "ausente");
  assert.equal(classificarPonto(fatos(), null, false), "independente");
});

test("rascunho salvo ou sugestão aceita sem envio não vira comportamento", () => {
  const s = sessaoInicial();
  const comRascunho: Sessao = { ...s, passo: 2, rascunho: { ...s.rascunho, corpo: "Bruno, me manda a planilha.", salvo: "Bruno, me manda a planilha." } };
  assert.equal(situacaoBossa(comRascunho), "pendente");
  assert.equal(observacoes(comRascunho, "maria").some((o) => o.id === "q3-prazos"), false);
  const avancou = noPasso(comRascunho, 3);
  assert.equal(situacaoBossa(avancou), "nao_enviado");
  const obs = observacoes(avancou, "maria").find((o) => o.id === "q3-prazos")!;
  assert.match(obs.texto, /Não há e-mail/);
  assert.deepEqual(obs.fontes, ["cronograma-bossa"]);
});

test("manter o original e aplicar a sugestão levam a relatórios diferentes para a Maria", () => {
  const base = noPasso(sessaoInicial(), 3);
  const manteve = comEnvio(base, { caminho: "original", ponto: "ausente", fatos: fatos({ impacto: "ausente" }) });
  const aplicou = comEnvio(base, { caminho: "sugestao", ponto: "com_apoio" });
  const sozinho = comEnvio(base, { caminho: "original", ponto: "independente" });
  const texto = (s: Sessao) => relatorio(3, s).linhas[0].observacoes.map((o) => o.texto).join(" ");
  assert.match(texto(manteve), /não explica o que dependia do prazo/);
  assert.match(texto(aplicou), /depois da revisão do agente/);
  assert.match(texto(sozinho), /sem sugestão do agente/);
  // O resultado do projeto é o mesmo nos três casos.
  for (const s of [manteve, aplicou, sozinho]) assert.equal(relatorio(3, s).linhas[0].resultado, "5 de 6");
  assert.equal(decisao(noPasso(sozinho, 6)).atencao, null);
  assert.ok(decisao(noPasso(aplicou, 6)).atencao);
  assert.match(medidasPiloto(noPasso(manteve, 6)).aplicou, /^Não\./);
  assert.match(medidasPiloto(noPasso(aplicou, 6)).aplicou, /com apoio/);
});

test("data errada no e-mail enviado aparece no relatório com a data do cronograma", () => {
  const s = comEnvio(noPasso(sessaoInicial(), 3), { fatos: fatos({ prazo: "incorreto", data_citada: "sexta, 18/09" }) });
  const t = relatorio(3, s).linhas[0].observacoes[0].texto;
  assert.match(t, /“sexta, 18\/09”/);
  assert.match(t, /quinta, 17\/09, às 12h/);
});

test("a Maria recebe um relatório por quinzena, e a decisão só aparece no último", () => {
  assert.deepEqual(quinzenasDisponiveis(0), [1]);
  assert.deepEqual(quinzenasDisponiveis(1), [1, 2]);
  assert.deepEqual(quinzenasDisponiveis(6), [1, 2, 3, 4, 5, 6]);
  const s = noPasso(sessaoInicial(), 6);
  assert.equal(relatorio(6, s).temDecisao, true);
  assert.equal(relatorio(5, s).temDecisao, false);
  assert.equal(relatorio(2, s).contexto?.fonte, "fila-engenharia");
  assert.equal(relatorio(6, s).linhas[2].percentual, "82% (+44 p.p.)");
  assert.equal(relatorio(5, s).linhas[2].resultado, "19 de 50");
});

test("tempo até o feedback útil: um dia útil depois do teste da Aurora", () => {
  assert.match(medidasPiloto(sessaoInicial()).tempo, /^1 dia útil/);
});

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
  assert.ok(d.some((p) => p.tipo === "igual" && p.texto.startsWith("Bruno, preciso da planilha de fornecedores")));
  assert.deepEqual(diferencas(antes, antes), [{ tipo: "igual", texto: antes }]);
  const comQuebra = "Oi, Bruno.\n\nPreciso da planilha até sexta.";
  const corrigido = "Oi, Bruno.\n\nPreciso da planilha até quinta.";
  const d2 = diferencas(comQuebra, corrigido);
  assert.deepEqual(d2.filter((p) => p.tipo !== "igual"), [
    { tipo: "sai", texto: "sexta" },
    { tipo: "entra", texto: "quinta" },
  ]);
});
