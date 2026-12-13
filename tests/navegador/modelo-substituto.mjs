// MODELO SUBSTITUTO DE TESTE. Não é o modelo da demonstração e não mede a qualidade dele.
//
// Um servidor local que responde no formato da API de mensagens, para exercitar de ponta a
// ponta a única chamada de IA do protótipo (a revisão do e-mail do Evento 4): rota, esquema,
// conferência em código e interface. Todas as respostas abaixo foram ESCRITAS PARA O TESTE,
// inclusive respostas erradas de propósito, que a conferência do protótipo precisa barrar.
//
//   node tests/navegador/modelo-substituto.mjs            # escuta em 127.0.0.1:3199
//   IA_MODO=ativa ANTHROPIC_API_KEY=substituto ANTHROPIC_BASE_URL=http://127.0.0.1:3199 npx next start -p 3101
//
// POST /_modo {"falha": 0|500|403|429, "atraso": ms, "defeito": ""|"data"|"igual"|"cliente_a"|"formato"|"otimista"|"marcacao"}
// GET  /_pedidos devolve o que foi pedido desde a última leitura: [{tipo, texto}].
import { createServer } from "node:http";

export const CURTO = "Bruno, tudo bem?\n\nPrecisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h.\n\nConsegue confirmar o envio?";
export const CURTO_REVISADO =
  "Bruno, tudo bem?\n\nPrecisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta para importar os dados e, se a planilha chegar depois, precisaremos remarcar o teste de segunda, 21/Set.\n\nConsegue confirmar o envio?";
export const EXPLICACAO_CURTO =
  "O prazo está claro, mas o Bruno ainda não sabe o que depende dessa entrega. Incluí a janela de importação da Engenharia e o risco de remarcação do teste, conforme o aprendizado do Cliente A.";
export const COMPLETO_REVISADO =
  "Bruno, tudo bem?\n\nPrecisamos receber a planilha de fornecedores até quinta, 17/Set, às 12h. A Engenharia reservou a sexta, 18/Set, para importar os dados. Se a planilha chegar depois, precisaremos remarcar o teste de segunda, 21/Set.\n\nObrigado, João";

const semAcento = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Classificação simples do texto, só para o substituto responder de forma coerente. */
function criterios(texto) {
  const t = semAcento(texto);
  const dia = /\bquinta\b|\b17\s*\/\s*(set|0?9)/.test(t);
  const hora = /\b12\s*h\b|meio[- ]dia/.test(t);
  const outra = /\b(1[0-689]|2[02-9])\s*\/\s*set|\b(?!12\s*h)\d{1,2}\s*h\b/.test(t.replace(/\b(18|21)\s*\/\s*set/g, ""));
  return {
    prazo: outra ? "incorreto" : dia && hora ? "correto" : "ausente",
    dependencia: /engenharia/.test(t) && /import/.test(t),
    consequencia: /teste/.test(t) && /remarc|reagend|adia/.test(t),
    fato_sem_apoio: /multa/.test(t) ? "haverá multa contratual" : "",
  };
}

const TUDO_CERTO = { prazo: "correto", dependencia: true, consequencia: true, fato_sem_apoio: "" };

function revisao(rascunho, defeito) {
  const c = criterios(rascunho);
  const completo = c.prazo === "correto" && c.dependencia && c.consequencia && !c.fato_sem_apoio;
  const curto = rascunho.trim() === CURTO;
  let r = completo
    ? { rascunho: c, precisa_de_ajuste: false, texto_revisado: "", revisado: c, explicacao: "" }
    : {
        rascunho: c,
        precisa_de_ajuste: true,
        texto_revisado: curto ? CURTO_REVISADO : COMPLETO_REVISADO,
        revisado: TUDO_CERTO,
        explicacao: curto ? EXPLICACAO_CURTO : "O rascunho ainda não informa tudo o que o Bruno precisa para agir. Incluí o prazo, a janela de importação da Engenharia e o risco de remarcação do teste.",
      };
  // Respostas erradas de propósito. A conferência em código do protótipo precisa tratá-las.
  if (defeito === "data") r = { ...r, precisa_de_ajuste: true, revisado: TUDO_CERTO, texto_revisado: CURTO_REVISADO.replace("quinta, 17/Set, às 12h", "sexta, 18/Set, às 16h") };
  if (defeito === "igual") r = { ...r, precisa_de_ajuste: true, revisado: TUDO_CERTO, texto_revisado: rascunho };
  if (defeito === "cliente_a") r = { ...r, precisa_de_ajuste: true, revisado: TUDO_CERTO, texto_revisado: `${CURTO_REVISADO}\n\nNo Cliente A, com o André, isso atrasou o teste.` };
  if (defeito === "formato") return { rascunho: "ok", texto: "sem os campos esperados" };
  // O modelo aprova um rascunho que não cumpre os critérios e não manda texto revisado.
  if (defeito === "otimista") r = { rascunho: TUDO_CERTO, precisa_de_ajuste: false, texto_revisado: "", revisado: TUDO_CERTO, explicacao: "" };
  // Texto revisado com marcação e explicação longa: precisa aparecer como texto simples e com no máximo duas frases.
  if (defeito === "marcacao")
    r = {
      ...r,
      precisa_de_ajuste: true,
      revisado: TUDO_CERTO,
      texto_revisado: `${CURTO_REVISADO}\n\n<b id="injetado">Abraço</b><img src=x onerror="window.__injetado=1">`,
      explicacao: "Primeira frase da explicação. Segunda frase da explicação. Terceira frase, que não deve aparecer. Quarta frase.",
    };
  return r;
}

const estado = { falha: 0, atraso: 0, defeito: "" };
let pedidos = [];

if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split("/").pop())) {
  createServer((req, res) => {
    let corpo = "";
    req.on("data", (c) => (corpo += c));
    req.on("end", () => {
      const json = (status, obj) => {
        res.writeHead(status, { "content-type": "application/json" });
        res.end(JSON.stringify(obj));
      };
      if (req.url === "/_modo") return Object.assign(estado, { falha: 0, atraso: 0, defeito: "" }, JSON.parse(corpo || "{}")), json(200, estado);
      if (req.url === "/_pedidos") {
        const p = pedidos;
        pedidos = [];
        return json(200, p);
      }
      if (!req.url.endsWith("/v1/messages")) return json(404, { type: "error", error: { type: "not_found_error", message: "rota desconhecida" } });
      const pedido = JSON.parse(corpo);
      const sistema = typeof pedido.system === "string" ? pedido.system : (pedido.system ?? []).map((b) => b.text).join("\n");
      const conteudo = pedido.messages.at(-1).content;
      const texto = typeof conteudo === "string" ? conteudo : conteudo.map((b) => b.text ?? "").join("\n");
      const rascunho = (texto.match(/<rascunho>\n([\s\S]*)\n<\/rascunho>/) ?? [])[1];
      const email = (texto.match(/<email>\n([\s\S]*)\n<\/email>/) ?? [])[1];
      const tipo = rascunho !== undefined ? "revisao" : email !== undefined ? "avaliacao" : "outro";
      pedidos.push({ tipo, texto: rascunho ?? email ?? "", doPeopleOS: sistema.startsWith("Você é o People OS"), temFatos: sistema.includes("<fatos_do_projeto>") });
      if (estado.falha) {
        const tipoErro = estado.falha === 403 ? "permission_error" : estado.falha === 429 ? "rate_limit_error" : "api_error";
        return json(estado.falha, { type: "error", error: { type: tipoErro, message: "falha simulada pelo modelo substituto" } });
      }
      const saida = tipo === "revisao" ? revisao(rascunho, estado.defeito) : tipo === "avaliacao" ? { email: criterios(email) } : {};
      const responder = () =>
        json(200, {
          id: "msg_substituto",
          type: "message",
          role: "assistant",
          model: "modelo-substituto-de-teste",
          content: [{ type: "text", text: JSON.stringify(saida) }],
          stop_reason: "end_turn",
          stop_sequence: null,
          usage: { input_tokens: 1, output_tokens: 1 },
        });
      if (estado.atraso) setTimeout(responder, estado.atraso);
      else responder();
    });
  }).listen(Number(process.env.PORTA || 3199), "127.0.0.1", () => console.log("modelo substituto de teste em 127.0.0.1:" + (process.env.PORTA || 3199)));
}
