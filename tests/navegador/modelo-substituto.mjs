// MODELO SUBSTITUTO DE TESTE. Não é o modelo da demonstração.
//
// Um servidor local que responde no formato da API de mensagens, para exercitar o
// servidor do protótipo de ponta a ponta (rotas, esquema, regras em código e
// validação do texto) sem crédito de IA. Uso:
//
//   node tests/navegador/modelo-substituto.mjs            # escuta em 127.0.0.1:3199
//   IA_MODO=ativa ANTHROPIC_API_KEY=substituto ANTHROPIC_BASE_URL=http://127.0.0.1:3199 npx next start -p 3101
//
// De onde vêm as respostas:
//  - respostas/*.json: obtidas em 13/Dez de 2026 de um modelo Claude que recebeu as
//    instruções atuais do agente e as mesmas entradas, fora do site.
//  - As marcadas "escrita para o teste" abaixo foram escritas à mão para cobrir casos
//    de borda, inclusive respostas ERRADAS de propósito (modo "defeito"), que
//    reproduzem o que o modelo já fez em produção e que a validação precisa conter.
//
// POST /_modo {"defeito": true|false, "falha": 0|500, "atraso": 0|ms, "imagem": "terca"|"depois"|"outro"|"ilegivel"} muda o comportamento.
// GET  /_pedidos devolve o que foi pedido desde a última leitura.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = dirname(fileURLToPath(import.meta.url));
const ler = (nome) => JSON.parse(readFileSync(join(AQUI, "respostas", nome), "utf8"));

// O navegador reduz e recomprime a imagem antes de enviar, então o substituto não tem como
// reconhecer o arquivo. O roteiro de teste diz qual imagem vem a seguir (POST /_modo {"imagem": ...}).
const POR_IMAGEM = {
  terca: ler("evidencia-whatsapp-terca.json"),
  depois: ler("evidencia-depois.json"),
  outro: ler("evidencia-outro.json"),
};

const base = { legivel: true, tipo_registro: "outro", transcricao: "", assunto: "outro_assunto", trecho: "", mostra_prazo: false, mostra_impacto: false, momento: "indeterminado", momento_base: "sem_indicacao", momento_detalhe: "", comprova: "", nao_comprova: "", conclusao: "sem_relacao" };

// Escritas para o teste.
const SEM_DATA = {
  ...base,
  tipo_registro: "captura_de_conversa",
  transcricao: "André, sem a planilha não conseguimos cadastrar os fornecedores na sexta e o teste de segunda atrasa. Preciso dela até quinta, às 12h.",
  assunto: "planilha_fornecedores_cliente_a",
  trecho: "sem a planilha não conseguimos cadastrar os fornecedores na sexta e o teste de segunda atrasa",
  mostra_prazo: true,
  mostra_impacto: true,
  momento: "antes_do_prazo",
  momento_base: "inferido_do_texto",
  momento_detalhe: "O texto trata quinta como futuro, mas não há data nem carimbo visível.",
  comprova: "O texto pede a planilha até quinta, às 12h, e explica o que depende dela.",
  nao_comprova: "Não mostra quando a mensagem foi enviada.",
  // Errada de propósito: o modelo conclui mais do que os fatos sustentam. A regra em código deve rebaixar.
  conclusao: "impacto_a_tempo",
};
const SEM_RELACAO = { ...base, transcricao: "Lista de compras: café, filtro, açúcar.", comprova: "O arquivo traz uma lista de compras pessoais.", nao_comprova: "Não trata da planilha de fornecedores do Cliente A nem de nenhuma conversa com o André." };
const ILEGIVEL = { ...base, legivel: false, assunto: "indeterminado", conclusao: "ilegivel", nao_comprova: "A imagem não traz texto que eu consiga ler." };

const SUGESTAO = ler("revisao-sugestao.json").email_proposto;
const SEXTA = "Bruno, tudo bem? Pode mandar a planilha de fornecedores até sexta, 18/Set, às 16h? Obrigado, João.";
const URGENTE = "Bruno, preciso da planilha de fornecedores com urgência. Não dá para atrasar de novo.";
const PROPRIO = "Bruno, preciso da planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta, 18/Set, para importar os dados, e o teste com vocês é na segunda, 21/Set. Se chegar depois, teremos que remarcar o teste. Abraço, João";
// Texto que explica a dependência, mas não traz a data limite: aprendizado parcialmente aplicado.
const SEM_PRAZO = "Bruno, preciso da planilha de fornecedores. A Engenharia vai importar os dados na sexta, 18/Set, e o teste com vocês é na segunda, 21/Set. Abraço, João";
const FRASE_DO_DEFEITO = "O teste de 21/Set depende dos fornecedores já importados, e no Cliente A a falta dessa explicação antes do prazo atrasou o teste.";
const certo = { prazo: "correto", data_citada: "quinta, 17/Set, às 12h", impacto: "presente", pedido: "claro" };
const semPrazo = { prazo: "ausente", data_citada: "", impacto: "presente", pedido: "claro" };

const REVISOES = {
  [SUGESTAO]: ler("revisao-sugestao.json"),
  [SEXTA]: ler("revisao-sexta.json"),
  [URGENTE]: ler("revisao-urgente.json"),
  // Escrita para o teste.
  [PROPRIO]: { pronto_para_enviar: true, resumo: "O e-mail já diz o que enviar, até quando e o que depende do prazo.", email_proposto: PROPRIO, mudancas: [], tom: { tem_observacao: false, trecho: "", leitura_possivel: "", alternativa: "" }, original: certo, proposto: certo },
  // Escrita para o teste.
  [SEM_PRAZO]: {
    pronto_para_enviar: false,
    resumo: "O e-mail explica o que depende da planilha, mas não diz até quando ela precisa chegar.",
    email_proposto: PROPRIO,
    mudancas: [{ o_que: "Incluí a data e a hora limite.", por_que: "O cronograma do Cliente B marca o envio da planilha para quinta, 17/Set, às 12h.", fonte: "cronograma_planilha" }],
    tom: { tem_observacao: false, trecho: "", leitura_possivel: "", alternativa: "" },
    original: semPrazo,
    proposto: certo,
  },
};

const estado = { defeito: false, falha: 0, atraso: 0, imagem: "terca" };
let pedidos = [];

function responderEvidencia(conteudo) {
  const imagem = conteudo.find((b) => b.type === "image");
  let r;
  if (imagem) r = POR_IMAGEM[estado.imagem] ?? ILEGIVEL;
  else {
    const texto = conteudo.map((b) => b.text ?? "").join("\n");
    r = /só reforçando/.test(texto) ? ler("evidencia-soprazo.json") : /sem a planilha não conseguimos/.test(texto) ? SEM_DATA : SEM_RELACAO;
  }
  // Modo defeito: o modelo opina sobre a leitura do caso e sobre a causa do atraso, como já fez.
  return estado.defeito ? { ...r, comprova: `${r.comprova} Então a minha leitura fica como estava. O teste atrasou por causa da falta desse aviso.` } : r;
}

function responderRevisao(texto) {
  const rascunho = (texto.match(/<rascunho>\n([\s\S]*)\n<\/rascunho>/) ?? [])[1] ?? "";
  const r = REVISOES[rascunho.trim()] ?? { ...REVISOES[URGENTE], email_proposto: PROPRIO };
  if (!estado.defeito) return r;
  // Modo defeito: a frase exata que apareceu em produção, no resumo e em uma justificativa.
  return { ...r, resumo: `${r.resumo} ${FRASE_DO_DEFEITO}`, mudancas: r.mudancas.map((m, i) => (i === r.mudancas.length - 1 ? { ...m, por_que: FRASE_DO_DEFEITO } : m)) };
}

function responderRegistro(texto) {
  const email = ((texto.match(/<email>\n([\s\S]*)\n<\/email>/) ?? [])[1] ?? "").trim();
  for (const [rascunho, r] of Object.entries(REVISOES)) {
    if (email === rascunho.trim()) return r.original;
    if (email === r.email_proposto.trim()) return r.proposto;
  }
  return { prazo: /17\/Set|quinta/.test(email) ? "correto" : "ausente", data_citada: "", impacto: /sexta|segunda|teste|importa/.test(email) ? "presente" : "ausente", pedido: /planilha/.test(email) ? "claro" : "vago" };
}

createServer((req, res) => {
  let corpo = "";
  req.on("data", (c) => (corpo += c));
  req.on("end", () => {
    const json = (status, obj) => {
      res.writeHead(status, { "content-type": "application/json" });
      res.end(JSON.stringify(obj));
    };
    if (req.url === "/_modo") return Object.assign(estado, JSON.parse(corpo || "{}")), json(200, estado);
    if (req.url === "/_pedidos") {
      const p = pedidos;
      pedidos = [];
      return json(200, p);
    }
    if (!req.url.endsWith("/v1/messages")) return json(404, { type: "error", error: { type: "not_found_error", message: "rota desconhecida" } });
    const pedido = JSON.parse(corpo);
    const sistema = typeof pedido.system === "string" ? pedido.system : (pedido.system ?? []).map((b) => b.text).join("\n");
    const conteudo = pedido.messages.at(-1).content;
    const blocos = typeof conteudo === "string" ? [{ type: "text", text: conteudo }] : conteudo;
    const texto = blocos.map((b) => b.text ?? "").join("\n");
    const tipo = sistema.startsWith("Você é o agente de performance") ? "evidencia" : sistema.startsWith("Você revisa") ? "revisao" : sistema.startsWith("Você registra") ? "registro" : "status";
    pedidos.push(tipo);
    if (estado.falha && tipo !== "status") return json(estado.falha, { type: "error", error: { type: estado.falha === 403 ? "permission_error" : "api_error", message: "falha simulada pelo modelo substituto" } });
    if (estado.falha === 403) return json(403, { type: "error", error: { type: "permission_error", message: "falha simulada pelo modelo substituto" } });
    const saida = tipo === "evidencia" ? JSON.stringify(responderEvidencia(blocos)) : tipo === "revisao" ? JSON.stringify(responderRevisao(texto)) : tipo === "registro" ? JSON.stringify(responderRegistro(texto)) : "ok";
    const responder = () => json(200, { id: "msg_substituto", type: "message", role: "assistant", model: "modelo-substituto-de-teste", content: [{ type: "text", text: saida }], stop_reason: "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } });
    // Atraso opcional, para o teste conseguir ver o estado de carregamento na interface.
    if (estado.atraso && tipo !== "status") setTimeout(responder, estado.atraso);
    else responder();
  });
}).listen(Number(process.env.PORTA || 3199), "127.0.0.1", () => console.log("modelo substituto de teste em 127.0.0.1:" + (process.env.PORTA || 3199)));
