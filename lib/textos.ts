/**
 * Textos que dependem do estado da sessão: painel do João, comportamentos
 * observados, relatório da Maria e medidas do piloto.
 * Tudo aqui é código determinístico sobre os registros. Nada vem do modelo de IA,
 * e nenhum texto cita o conteúdo do registro pessoal que o João anexou.
 */

import type { LeituraAurora } from "./ai/tipos";
import { dataComDia, dataCurta, diasUteisEntre, hora, pct } from "./datas";
import { LIMITE_DA_DELEGACAO, NIVEIS, efeitosDaDecisao, recomendacao } from "./delegacao";
import { ORIGEM_DO_REGISTRO, SEM_CAUSA, fatosAurora, resumoParaMaria } from "./fatos";
import { adocao, aceite, prazos, type Fracao } from "./kpi";
import { CLIENTES, FILA_ENGENHARIA, KPIS, MARCOS, PLANILHAS, TREINAMENTOS, type Cliente, type FonteId, type KpiId } from "./records";
import { decisaoDesatualizada, decisaoVigente, hojeDe, leituraAurora, momento, situacaoBossa, type Sessao, type SituacaoBossa } from "./sessao";

type Voz = "joao" | "maria";

/** "{S}" vira "Você"/"João" em início de frase; "{s}" vira "você"/"João" no meio. */
function voz(texto: string, v: Voz): string {
  return texto.replaceAll("{S}", v === "joao" ? "Você" : "João").replaceAll("{s}", v === "joao" ? "você" : "João");
}

const pA = PLANILHAS.aurora;
const pB = PLANILHAS.bossa;

/* ------------------------------------------------------------------ */
/* O que a Maria vê e quando                                           */
/* ------------------------------------------------------------------ */

/**
 * A Maria recebe o resumo quando a quinzena fecha. Enquanto o agente ainda está
 * conferindo os registros da Aurora com o João (momento 0), ela vê a situação de 21/08.
 */
export const momentoMaria = (s: Sessao): number => (momento(s) === 0 ? -1 : momento(s));
export const hojeMaria = (s: Sessao): string => (momento(s) === 0 ? "2026-08-21" : hojeDe(s));

/* ------------------------------------------------------------------ */
/* Feedback sobre a Aurora (conversa privada do João)                  */
/* ------------------------------------------------------------------ */

/** O feedback privado ao João sobre a Aurora, conforme os registros disponíveis. */
export function feedbackAurora(leitura: LeituraAurora): { titulo: string; texto: string } {
  switch (leitura) {
    case "impacto_a_tempo":
      return {
        titulo: "Você avisou o cliente antes do prazo",
        texto:
          "Você explicou ao André, antes do prazo, o que dependia da planilha. Retiro a observação de que essa explicação só apareceu depois do meio-dia de quinta. Fica um ponto para as próximas: o aviso estava fora do e-mail do projeto, que é o registro que a Aurora e a ABC consultam.",
      };
    case "impacto_sem_data":
      return {
        titulo: "Aviso registrado, data não comprovada",
        texto:
          "O registro mostra que você explicou ao André o que dependia da planilha. A data do envio não aparece, então não posso afirmar que foi antes de quinta ao meio-dia. Reconheço a explicação e deixo o momento em aberto. Se tiver uma versão em que a data apareça, anexe.",
      };
    case "so_prazo":
      return {
        titulo: "Prazo reforçado, aviso das consequências em aberto",
        texto:
          "O registro confirma que você reforçou o prazo com o André. Ele não mostra quando o André soube o que dependia do prazo. Reconheço o reforço e deixo esse ponto em aberto, sem concluir que o aviso faltou.",
      };
    default:
      return {
        titulo: "Prazo claro; aviso das consequências não encontrado antes do prazo",
        texto:
          "Você deixou o prazo claro desde segunda e voltou ao assunto na quarta. Nos registros que eu leio, a explicação do que dependia do prazo só aparece na quinta, às 14h05, duas horas depois do meio-dia combinado. Isso não quer dizer que você não avisou antes: quer dizer que eu não encontrei esse aviso.",
      };
  }
}

/** Por que um registro não mudou a leitura. */
export const SEM_MUDANCA: Record<"fora_do_prazo" | "outro_cliente" | "sem_relacao" | "ilegivel" | "repetido", string> = {
  fora_do_prazo: "A mensagem é de depois do prazo de quinta, 27/08, às 12h. Ela não mostra um aviso anterior ao prazo. A leitura anterior continua valendo.",
  outro_cliente: "O registro trata de outro cliente ou de outro projeto. Ele não diz nada sobre a planilha da Aurora. A leitura anterior continua valendo.",
  sem_relacao: "O registro não fala do prazo da planilha da Aurora nem do que dependia dele. A leitura anterior continua valendo.",
  ilegivel: "Não consegui ler o texto do arquivo. Envie uma captura mais nítida ou o e-mail em texto. A leitura anterior continua valendo.",
  repetido: "Este registro não acrescenta ao que já estava anexado. A leitura continua a mesma.",
};

export const NAO_MUDA_AURORA = "O resultado não muda: o teste da Aurora continua registrado em 02/09, dois dias úteis depois do combinado, e a Aurora segue com 3 de 4 marcos na data.";

/* ------------------------------------------------------------------ */
/* Comportamento observado (histórico completo)                        */
/* ------------------------------------------------------------------ */

export interface Observacao {
  id: string;
  kpi: KpiId;
  quando: string;
  texto: string;
  fontes: FonteId[];
}

function obsAurora(s: Sessao, v: Voz): string {
  const base = `{S} pediu a planilha ao André na segunda, 24/08, já com o prazo, e voltou ao assunto na quarta.`;
  if (v === "maria") return `${base} ${resumoParaMaria(fatosAurora(s))}`;
  const emails = `Nos e-mails do projeto, essa explicação só aparece na quinta, às 14h05, depois do prazo.`;
  switch (leituraAurora(s)) {
    case "impacto_a_tempo":
      return `${base} O registro que você anexou mostra que, antes do prazo, você explicou ao André o que dependia da planilha. ${emails}`;
    case "impacto_sem_data":
      return `${base} O registro que você anexou mostra a sua explicação ao André sobre o que dependia do prazo, mas a data do envio não aparece. ${emails}`;
    case "so_prazo":
      return `${base} O registro que você anexou confirma o reforço do prazo, mas não mostra quando o André soube o que dependia dele. ${emails}`;
    default:
      return `${base} Nos registros do projeto, a explicação do que dependia do prazo só aparece no e-mail de quinta, às 14h05, depois do meio-dia combinado. Não há registro de aviso anterior.`;
  }
}

function obsBossa(sit: SituacaoBossa, s: Sessao): string | null {
  const env = s.rascunho.enviado;
  const fecho = `O Bruno enviou a planilha na quinta, ${dataCurta(pB.recebida)}, às ${hora(pB.recebida)}. Os registros não mostram se foi por causa do e-mail.`;
  let texto: string;
  switch (sit) {
    case "pendente":
      return null;
    case "nao_enviado":
      return `Não há e-mail de {s} ao Bruno sobre a planilha na semana do prazo. O Bruno enviou na quinta, ${dataCurta(pB.recebida)}, às ${hora(pB.recebida)}, mesmo assim. O comportamento não pôde ser observado.`;
    case "independente":
      texto = `Em 14/09, {s} explicou ao Bruno o que dependia da planilha: a importação na sexta e o teste na segunda. Escreveu isso sem sugestão do agente.`;
      break;
    case "com_apoio":
      texto = `Em 14/09, {s} explicou ao Bruno o que dependia da planilha: a importação na sexta e o teste na segunda. O primeiro rascunho não trazia essa explicação; ela entrou depois da revisão do agente.`;
      break;
    case "sugerido":
      texto = `Em 14/09, {s} enviou ao Bruno o e-mail com o prazo e o que dependia da planilha: a importação na sexta e o teste na segunda. O texto partiu de uma sugestão do agente.`;
      break;
    case "ausente":
      texto = `Em 14/09, {s} escreveu ao Bruno sobre a planilha. O e-mail enviado não explica o que dependia do prazo.`;
      break;
  }
  if (env?.fatos.prazo === "incorreto") {
    texto += ` O e-mail cita ${env.fatos.data_citada ? `“${env.fatos.data_citada}”` : "outra data"} como prazo; o cronograma diz quinta, 17/09, às 12h.`;
  } else if (env?.fatos.prazo === "ausente") {
    texto += ` O e-mail não diz até quando a planilha deveria chegar.`;
  }
  return `${texto} ${fecho}`;
}

/**
 * Todas as observações já registradas, da mais antiga para a mais recente.
 * `m` é o momento de quem lê: a Maria só recebe o que a quinzena fechada já trouxe.
 */
export function observacoes(s: Sessao, v: Voz, m: number = momento(s)): Observacao[] {
  const sit = situacaoBossa(s);
  const temRegistro = fatosAurora(s).origemDoAviso !== null || leituraAurora(s) === "so_prazo";
  const lista: Observacao[] = [];
  const add = (o: Observacao) => lista.push({ ...o, texto: voz(o.texto, v) });

  add({
    id: "aurora-cronograma",
    kpi: "prazos",
    quando: "2026-08-14",
    texto: "Na reunião de início da Aurora, {s} registrou no cronograma quem envia cada dado e em que data. A Aurora aceitou o cronograma em 14/08.",
    fontes: ["cronograma-aurora"],
  });
  add({
    id: "aurora-fluxo",
    kpi: "aceite",
    quando: "2026-08-19",
    texto: "O desenho do fluxo de aprovação da Aurora foi aceito na primeira revisão, em 19/08.",
    fontes: ["entregas-aurora"],
  });
  if (m >= 0) {
    add({
      id: "aurora-planilha",
      kpi: "prazos",
      quando: "2026-09-02",
      texto: obsAurora(s, v),
      fontes: temRegistro ? ["emails-aurora", "evidencia-anexada", "cronograma-aurora"] : ["emails-aurora", "cronograma-aurora"],
    });
    add({
      id: "aurora-relatorio",
      kpi: "aceite",
      quando: "2026-08-28",
      texto: "O relatório de pedidos voltou em 26/08 porque faltava a coluna de centro de custo, que estava na ata de requisitos de 13/08. Não foi um pedido novo da Aurora. {S} corrigiu e a Aurora aceitou em 28/08.",
      fontes: ["entregas-aurora"],
    });
  }
  if (m >= 3) {
    const bossa = obsBossa(sit, s);
    if (bossa) {
      add({
        id: "bossa-planilha",
        kpi: "prazos",
        quando: "2026-09-17",
        texto: bossa,
        fontes: sit !== "nao_enviado" ? ["email-bossa-enviado", "cronograma-bossa"] : ["cronograma-bossa"],
      });
    }
    add({
      id: "bossa-fluxo",
      kpi: "aceite",
      quando: "2026-09-18",
      texto: "O desenho do fluxo e o roteiro do teste da Bossa foram aceitos na primeira revisão.",
      fontes: ["entregas-bossa"],
    });
  }
  if (m >= 5) {
    add({
      id: "bossa-marcos",
      kpi: "prazos",
      quando: "2026-10-02",
      texto: "O teste da Bossa aconteceu em 21/09 e o uso começou em 02/10, nas datas combinadas.",
      fontes: ["cronograma-bossa"],
    });
    add({
      id: "bossa-relatorio",
      kpi: "aceite",
      quando: "2026-09-24",
      texto: "Antes de configurar o relatório da Bossa, {s} mandou ao Bruno uma linha de exemplo e pediu confirmação dos campos. O Financeiro pediu a data do pedido, que entrou antes da entrega. O relatório foi aceito na primeira revisão. Na Aurora, o mesmo relatório tinha voltado.",
      fontes: ["emails-bossa-relatorio", "entregas-bossa"],
    });
    add({
      id: "bossa-uso",
      kpi: "adocao",
      quando: "2026-10-14",
      texto: "{S} viu o uso baixo em 13/10, três dias antes de a medição fechar, e perguntou ao Bruno o que tinha acontecido. O agente não tinha avisado. O Bruno contou que Operações e Comercial estavam em uma convenção no dia do treinamento, e {s} marcou uma segunda turma para 20/10.",
      fontes: ["emails-bossa-uso", "convite-treinamento", "uso-bossa"],
    });
  }
  if (m >= 6) {
    add({
      id: "bossa-segunda-turma",
      kpi: "adocao",
      quando: "2026-10-30",
      texto: `{S} conduziu a segunda turma (${TREINAMENTOS.segundo.presentes} de ${TREINAMENTOS.segundo.convidados} convidados presentes) e voltou a conferir o uso. O aumento veio depois do treinamento. Os dados não mostram quanto dele se deve ao treinamento.`,
      fontes: ["uso-bossa", "convite-treinamento"],
    });
  }
  return lista;
}

/* ------------------------------------------------------------------ */
/* Painel do João                                                      */
/* ------------------------------------------------------------------ */

/** "O que observamos": uma leitura curta por indicador, sempre do que já aconteceu. */
export function observamos(s: Sessao): Record<KpiId, string | null> {
  const m = momento(s);
  const sit = situacaoBossa(s);
  const leitura = leituraAurora(s);

  let prazo: string;
  if (m < 0) prazo = "A Aurora aceitou o cronograma em 14/08, e o fluxo de aprovação ficou pronto um dia antes do combinado.";
  else if (m < 3) {
    const atraso = "O teste da Aurora aconteceu dois dias úteis depois do combinado.";
    prazo =
      leitura === "impacto_a_tempo"
        ? `${atraso} Você avisou o cliente antes do prazo sobre o que dependia da planilha, por fora do e-mail do projeto.`
        : leitura === "impacto_sem_data"
          ? `${atraso} O registro que você anexou mostra o seu aviso ao cliente, sem data visível.`
          : leitura === "so_prazo"
            ? `${atraso} Você informou e reforçou o prazo. O momento do aviso das consequências está em aberto.`
            : `${atraso} Você informou o prazo cedo. Nos registros do projeto, o aviso das consequências só aparece depois do prazo.`;
  } else {
    const resultado = m >= 5 ? "Os 4 marcos da Bossa foram concluídos na data." : "A planilha chegou no prazo e o teste aconteceu na data.";
    prazo =
      sit === "independente"
        ? `Na Bossa, você explicou ao cliente o que dependia do prazo, sem apoio do agente. ${resultado}`
        : sit === "com_apoio"
          ? `Na Bossa, a explicação do que dependia do prazo entrou no e-mail depois da revisão do agente. ${resultado}`
          : sit === "sugerido"
            ? `Na Bossa, o e-mail ao cliente partiu da sugestão do agente, com o prazo e o que dependia dele. ${resultado}`
            : `Na Bossa, o e-mail ao cliente não explicou o que dependia do prazo. ${resultado} O resultado e a comunicação ficam registrados separadamente.`;
  }

  let ac: string;
  if (m < 0) ac = "O desenho do fluxo de aprovação da Aurora foi aceito na primeira revisão.";
  else if (m < 5) {
    ac = "O relatório de pedidos da Aurora voltou uma vez: faltava a coluna de centro de custo, que estava na ata de requisitos. Você corrigiu e a Aurora aceitou em 28/08.";
    if (m >= 3) ac += " Na Bossa, as duas primeiras entregas foram aceitas na primeira revisão.";
  } else ac = "Na Bossa, você confirmou os campos do relatório com uma linha de exemplo antes de configurar. As 3 entregas foram aceitas na primeira revisão.";

  const ad =
    m >= 6
      ? "Depois da segunda turma, o uso foi de 19 para 41 pessoas. Os dados não mostram quanto do aumento se deve ao treinamento."
      : m >= 5
        ? "Você viu o uso baixo antes de a medição fechar, soube pelo Bruno que duas áreas perderam o treinamento e marcou uma segunda turma."
        : null;

  return { prazos: prazo, aceite: ac, adocao: ad };
}

export interface Projeto {
  cliente: Cliente;
  nome: string;
  situacao: string;
  compromissos: string[];
}

/** "Seus projetos": situação e próximos compromissos, só com o que já se sabe na data. */
export function projetos(s: Sessao): Projeto[] {
  const hoje = hojeDe(s);
  const p = prazos(hoje);
  const lista: Projeto[] = [];
  for (const cliente of ["aurora", "bossa"] as Cliente[]) {
    const marcos = MARCOS.filter((x) => x.cliente === cliente);
    const feitos = p.porCliente[cliente];
    const futuros = marcos.filter((x) => x.combinado > hoje);
    const planilha = PLANILHAS[cliente];
    if (cliente === "bossa" && hoje < "2026-09-08") {
      lista.push({ cliente, nome: "Bossa", situacao: "Começa em 08/09.", compromissos: [] });
      continue;
    }
    const pendentes = futuros.map((x) => ({ data: x.combinado, texto: `${x.nome}: ${dataComDia(x.combinado)}` }));
    if (planilha.prazo.slice(0, 10) > hoje) {
      pendentes.push({ data: planilha.prazo.slice(0, 10), texto: `Planilha de fornecedores do ${CLIENTES[cliente].contato}: até ${dataComDia(planilha.prazo)}, às ${hora(planilha.prazo)}` });
    }
    const compromissos = pendentes.sort((x, y) => x.data.localeCompare(y.data)).map((x) => x.texto);
    const concluida = !futuros.length;
    const situacao = concluida
      ? cliente === "aurora"
        ? `Implantação concluída em 04/09. ${feitos!.num} de ${feitos!.den} marcos na data combinada.`
        : `Em uso desde 02/10. ${feitos!.num} de ${feitos!.den} marcos na data combinada.`
      : feitos
        ? `Em implantação. ${feitos.num} de ${feitos.den} marcos vencidos concluídos na data.`
        : "Em implantação. Nenhum marco venceu ainda.";
    lista.push({ cliente, nome: CLIENTES[cliente].nome, situacao, compromissos: compromissos.slice(0, 3) });
  }
  return lista;
}

export interface Foco {
  texto: string;
  /** Atalho para a conversa com o agente, quando a ação está lá. */
  conversa?: string;
}

/** "Seu próximo foco": uma coisa só, a próxima. */
export function focoJoao(s: Sessao): Foco {
  switch (momento(s)) {
    case -1:
      return {
        texto: `A planilha de fornecedores do André precisa chegar até ${dataComDia(pA.prazo)}, às ${hora(pA.prazo)}. A Engenharia reservou a ${dataComDia(pA.importacaoReservada)} para importar os fornecedores, e o teste com Compras da Aurora está marcado para ${dataComDia(pA.testeCombinado)}.`,
      };
    case 0:
      return { texto: "O agente tem uma pergunta sobre o teste da Aurora, que aconteceu dois dias úteis depois do combinado.", conversa: "Ver a conversa com o agente" };
    case 1:
      return { texto: "A Bossa começa em 08/09 e também depende de uma planilha de fornecedores. É a próxima entrega parecida com a da Aurora." };
    case 2:
      return { texto: `Escrever ao Bruno hoje sobre a planilha de fornecedores, que vence na ${dataComDia(pB.prazo)}, às ${hora(pB.prazo)}.`, conversa: "Abrir a conversa com o agente" };
    case 3:
      return { texto: "O teste da Bossa aconteceu hoje, na data combinada. A Bossa começa a usar o sistema em 02/10." };
    case 5:
      return { texto: "Conferir se quem perdeu o primeiro treinamento passa a enviar pedidos depois da turma de 20/10. A segunda medição fecha em 30/10." };
    default: {
      const efeito = efeitosDaDecisao(s);
      if (efeito) return { texto: efeito.paraJoao };
      return { texto: "A segunda medição da Bossa fechou em 82%, acima da meta acordada de 75%. O acompanhamento do uso segue por seis meses." };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Relatório do João para a Maria (sob demanda)                        */
/* ------------------------------------------------------------------ */

export interface LinhaRelatorio {
  kpi: KpiId;
  nome: string;
  /** "3 de 4" */
  resultado: string;
  percentual: string | null;
  denominador: string;
  /** Posição frente à referência interna de pleno. Só a gestão vê. */
  situacao: "abaixo" | "na_referencia" | "sem_medida";
  amostra: string | null;
  observacoes: Observacao[];
}

export interface RelatorioMaria {
  ate: string;
  acao: string;
  porQue: { texto: string; fontes: FonteId[] }[];
  incertezas: string[];
  /** Há uma decisão de delegação para tomar. */
  temDecisao: boolean;
  linhas: LinhaRelatorio[];
  contexto: { texto: string; fonte: FonteId } | null;
}

const situacao = (f: Fracao, meta: number): LinhaRelatorio["situacao"] => (f.valor >= meta ? "na_referencia" : "abaixo");

const partes = (por: Partial<Record<Cliente, Fracao>>, unidade: string) =>
  [por.aurora && `${por.aurora.den} da Aurora`, por.bossa && `${por.bossa.den} da Bossa`].filter(Boolean).join(" e ") + ` (${unidade})`;

function linhas(s: Sessao, ate: string, m: number): LinhaRelatorio[] {
  const obs = observacoes(s, "maria", m);
  const p = prazos(ate);
  const a = aceite(ate);
  const u = adocao(ate);
  const meta = (k: KpiId) => KPIS[k].metas.pleno;
  const doKpi = (k: KpiId) => obs.filter((o) => o.kpi === k).reverse();

  const linhaAdocao: LinhaRelatorio =
    u.estado === "medido"
      ? {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: `${u.atual.num} de ${u.atual.den}`,
          percentual: pct(u.atual.num, u.atual.den) + (u.variacaoPontos !== null ? ` (${u.variacaoPontos > 0 ? "+" : ""}${String(u.variacaoPontos).replace(".", ",")} p.p.)` : ""),
          denominador: `50 pessoas habilitadas na Bossa, medição de ${dataCurta(u.atual.inicio)} a ${dataCurta(u.atual.fim)}`,
          situacao: situacao(u.atual, meta("adocao")),
          amostra: null,
          observacoes: doKpi("adocao"),
        }
      : {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: u.estado === "aguardando" ? "Aguardando início do uso" : "Medição em andamento",
          percentual: null,
          denominador: u.estado === "aguardando" ? "Nenhum cliente do João começou a usar o sistema ainda." : `A Bossa começou a usar em 02/10. A primeira medição de 14 dias fecha em ${dataCurta(u.fechaEm)}.`,
          situacao: "sem_medida",
          amostra: null,
          observacoes: [],
        };

  return [
    {
      kpi: "prazos",
      nome: KPIS.prazos.nome,
      resultado: `${p.num} de ${p.den}`,
      percentual: pct(p.num, p.den),
      denominador: `${p.den} marcos já vencidos: ${partes(p.porCliente, "datas combinadas com o cliente")}`,
      situacao: situacao(p, meta("prazos")),
      amostra:
        p.den < p.minimoParaMeta && p.num < p.den
          ? `Com ${p.den} marcos, um único atraso deixa o resultado em ${pct(p.num, p.den)}. A referência de ${meta("prazos")}% só volta a ser alcançável com ${p.minimoParaMeta} marcos. A amostra ainda é pequena para comparar com a referência.`
          : null,
      observacoes: doKpi("prazos"),
    },
    {
      kpi: "aceite",
      nome: KPIS.aceite.nome,
      resultado: `${a.num} de ${a.den}`,
      percentual: pct(a.num, a.den),
      denominador: `${a.den} entregas revisadas: ${partes(a.porCliente, "o que o cliente conferiu")}`,
      situacao: situacao(a, meta("aceite")),
      amostra: a.den < 5 ? `São só ${a.den} entregas revisadas. Uma devolução muda muito o percentual.` : null,
      observacoes: doKpi("aceite"),
    },
    linhaAdocao,
  ];
}

export function relatorioMaria(s: Sessao): RelatorioMaria {
  const m = momentoMaria(s);
  const ate = hojeMaria(s);
  const sit = situacaoBossa(s);
  const f = fatosAurora(s);
  const base = { ate, linhas: linhas(s, ate, m), contexto: m >= 1 ? { texto: FILA_ENGENHARIA.texto, fonte: "fila-engenharia" as FonteId } : null };

  const auroraResultado = {
    texto: "O teste da Aurora aconteceu em 02/09, dois dias úteis depois do combinado. A Aurora fechou com 3 de 4 marcos na data.",
    fontes: ["cronograma-aurora"] as FonteId[],
  };
  const auroraComunicacao = { texto: resumoParaMaria(f), fontes: (f.origemDoAviso || f.leitura === "so_prazo" ? ["emails-aurora", "evidencia-anexada"] : ["emails-aurora"]) as FonteId[] };
  const incertezasAurora = [
    SEM_CAUSA,
    "Com poucos marcos, um único atraso muda muito o percentual. A amostra é pequena.",
    ...(f.origemDoAviso || f.leitura === "so_prazo" ? [ORIGEM_DO_REGISTRO] : []),
  ];

  if (m < 0) {
    return {
      ...base,
      acao: "Nenhuma ação necessária neste momento.",
      porQue: [{ texto: "A Aurora está dentro do cronograma: 2 de 2 marcos na data e 1 de 1 entrega aceita na primeira revisão.", fontes: ["cronograma-aurora", "entregas-aurora"] }],
      incertezas: ["São duas semanas de projeto. É cedo para qualquer conclusão."],
      temDecisao: false,
    };
  }
  if (m <= 2) {
    return {
      ...base,
      acao:
        f.avisoAntesDoPrazo === "confirmado"
          ? "Nenhuma intervenção necessária. Vale combinar com o João que os avisos ao cliente fiquem também no e-mail do projeto."
          : "Acompanhar a próxima entrega comparável: a planilha da Bossa, com prazo em 17/09. Um atraso isolado não pede uma conversa formal.",
      porQue: [auroraResultado, auroraComunicacao],
      incertezas: incertezasAurora,
      temDecisao: false,
    };
  }
  if (m === 3) {
    const bossa: Record<SituacaoBossa, string> = {
      independente: "Na Bossa, o João explicou ao cliente o que dependia do prazo, sem apoio do agente.",
      com_apoio: "Na Bossa, o e-mail ao cliente explicou o que dependia do prazo depois da revisão do agente.",
      sugerido: "Na Bossa, o e-mail ao cliente explicou o que dependia do prazo. O texto partiu de uma sugestão do agente.",
      ausente: "Na Bossa, o e-mail enviado ao cliente não explicou o que dependia do prazo.",
      nao_enviado: "Não há e-mail do João ao cliente sobre a planilha da Bossa.",
      pendente: "A comunicação com o cliente da Bossa ainda não foi observada.",
    };
    return {
      ...base,
      acao:
        sit === "independente"
          ? "Nenhuma intervenção necessária. O João explicou as dependências ao cliente na entrega seguinte à da Aurora."
          : sit === "ausente"
            ? "Acompanhar. A comunicação de dependências ao cliente ainda não apareceu, embora o prazo da Bossa tenha sido cumprido."
            : "Nenhuma intervenção necessária. Na próxima entrega, observar se a explicação aparece sem apoio do agente.",
      porQue: [
        { texto: bossa[sit], fontes: s.rascunho.enviado ? ["email-bossa-enviado"] : ["cronograma-bossa"] },
        { texto: "A planilha da Bossa chegou no prazo e o teste aconteceu em 21/09, na data combinada. Os registros não mostram se o e-mail teve relação com isso.", fontes: ["cronograma-bossa"] },
        auroraComunicacao,
      ],
      incertezas: ["É a primeira entrega comparável depois da Aurora. Uma ocorrência não é um padrão.", ...(sit === "com_apoio" || sit === "sugerido" ? ["Usar o apoio do agente não é falha. Só não mostra ainda como o João faz sem ele."] : [])],
      temDecisao: false,
    };
  }
  if (m === 5) {
    return {
      ...base,
      acao: "Acompanhar a segunda medição de uso da Bossa, em 30/10. Nenhuma intervenção: o João já agiu.",
      porQue: [
        { texto: "Na primeira medição, 19 das 50 pessoas habilitadas enviaram um pedido de compra (38%). A meta acordada com a Bossa é 75%.", fontes: ["uso-bossa"] },
        {
          texto: "O João viu o uso baixo antes de a medição fechar, perguntou ao cliente e marcou uma segunda turma para 20/10. O agente não tinha avisado.",
          fontes: ["emails-bossa-uso", "convite-treinamento"],
        },
      ],
      incertezas: ["Ainda não há como saber se a segunda turma muda o uso. A próxima medição fecha em 30/10."],
      temDecisao: false,
    };
  }
  const r = recomendacao(s);
  return { ...base, acao: r.texto, porQue: r.porQue, incertezas: r.incertezas, temDecisao: true };
}

/* ------------------------------------------------------------------ */
/* Situação da decisão, para as telas que só precisam do resumo        */
/* ------------------------------------------------------------------ */

export function resumoDaDecisao(s: Sessao): string | null {
  const d = decisaoVigente(s);
  if (d) return d.escolha === "nao_delegar" ? "Você decidiu não delegar a reunião inicial agora." : `Você registrou a delegação: ${NIVEIS[d.escolha].curto}.`;
  if (decisaoDesatualizada(s)) return "As evidências mudaram depois da sua decisão. Ela precisa ser reconfirmada.";
  return null;
}

export { LIMITE_DA_DELEGACAO };

/* ------------------------------------------------------------------ */
/* Como um piloto mediria o resultado                                  */
/* ------------------------------------------------------------------ */

export const FEEDBACK_AURORA_EM = "2026-09-03T09:02";

export interface MedidaPiloto {
  id: string;
  objetivo: "Experiência do colaborador" | "Eficiência operacional" | "Qualidade das decisões sobre pessoas";
  nome: string;
  oQue: string;
  porQue: string;
  comparacao: string;
  nesteCaso: string;
}

export function medidasPiloto(s: Sessao): MedidaPiloto[] {
  const dias = diasUteisEntre(pA.testeRealizado, FEEDBACK_AURORA_EM);
  const sit = situacaoBossa(s);
  const aplicou: Record<SituacaoBossa, string> = {
    pendente: "Ainda não observado.",
    independente: "Aplicado sem apoio: na Bossa, o e-mail do João já explicava o que dependia do prazo.",
    com_apoio: "Aplicado com apoio da IA: na Bossa, a explicação entrou depois da revisão do agente.",
    sugerido: "Aplicado com apoio da IA: na Bossa, o e-mail enviado partiu da sugestão do agente.",
    ausente: "Não aplicado: na Bossa, o e-mail enviado não explicava o que dependia do prazo.",
    nao_enviado: "Sem evidência suficiente: não houve e-mail do João ao cliente sobre a planilha.",
  };
  const d = decisaoVigente(s);
  return [
    {
      id: "tempo-feedback",
      objetivo: "Experiência do colaborador",
      nome: "Tempo até o feedback útil",
      oQue: "Dias úteis entre um evento de trabalho e o primeiro feedback específico que a pessoa recebe sobre ele.",
      porQue: "Feedback só ajuda enquanto a pessoa ainda pode agir sobre a situação ou sobre a próxima parecida.",
      comparacao: "No processo atual, o mesmo intervalo é medido em uma amostra de avaliações do último ciclo: da data do evento citado até a conversa semestral.",
      nesteCaso: `${dias} dia útil entre o teste da Aurora (${dataCurta(pA.testeRealizado)}) e a conversa com o agente (${dataCurta(FEEDBACK_AURORA_EM)}).`,
    },
    {
      id: "percepcao",
      objetivo: "Experiência do colaborador",
      nome: "Percepção dos colaboradores sobre utilidade e justiça dos feedbacks",
      oQue: "Pesquisa curta e anônima, a cada trimestre: o feedback foi útil? Foi justo com o que estava ao meu alcance?",
      porQue: "Feedback rápido que a pessoa considera injusto ou invasivo piora a experiência em vez de melhorar.",
      comparacao: "As mesmas perguntas são feitas a quem continua no ciclo semestral. A taxa de interpretações contestadas pelos colaboradores entra como sinal complementar.",
      nesteCaso: s.contestada ? "Não medido na demonstração. O João sinalizou uma interpretação como incorreta, e isso ficou visível para a Maria." : "Não medido na demonstração.",
    },
    {
      id: "tempo-gestores",
      objetivo: "Eficiência operacional",
      nome: "Tempo gasto pelos gestores com gestão de desempenho",
      oQue: "Horas por gestor por mês, no total: ler alertas e relatórios do agente, conversar com a equipe e cumprir o ciclo formal.",
      porQue: "Se o agente só troca a avaliação semestral por uma fila de alertas, o gestor não ganhou tempo.",
      comparacao: "O registro de horas dos gestores do piloto é comparado com o levantamento do último ciclo semestral, por pessoa avaliada.",
      nesteCaso: "Não medido na demonstração.",
    },
    {
      id: "aplicacao",
      objetivo: "Qualidade das decisões sobre pessoas",
      nome: "Aplicação do feedback na próxima entrega comparável",
      oQue: "Na entrega seguinte parecida, o ponto do feedback apareceu? Quatro respostas: sem apoio, com apoio da IA, não aplicado ou sem evidência suficiente.",
      porQue: "Mostra se o feedback mudou o trabalho, e separa o que a pessoa já faz sozinha do que ainda faz com apoio.",
      comparacao: "O processo atual não tem esse registro. A linha de base vem de uma revisão manual, pelos gestores, de uma amostra de casos do último ciclo.",
      nesteCaso: aplicou[sit],
    },
    {
      id: "delegacao",
      objetivo: "Qualidade das decisões sobre pessoas",
      nome: "Sucesso após a delegação de novas responsabilidades",
      oQue: "Das responsabilidades delegadas, quantas foram cumpridas no nível de supervisão combinado, na avaliação do gestor 60 dias depois.",
      porQue: "É o resultado que importa: decisões melhores sobre quanta autonomia dar e a quem.",
      comparacao: "Delegações feitas no mesmo período por gestores fora do piloto, avaliadas com o mesmo critério.",
      nesteCaso: !d
        ? "Ainda sem decisão registrada pela Maria."
        : d.escolha === "nao_delegar"
          ? "A Maria decidiu não delegar agora. Nada a medir neste caso."
          : "Ainda não medido: a reunião com o próximo cliente não aconteceu.",
    },
  ];
}
