/**
 * Textos que dependem do estado da sessão: entradas do painel do João,
 * comportamentos observados e relatórios quinzenais da Maria.
 * Tudo aqui é código determinístico sobre os registros; nada vem do modelo de IA,
 * exceto o trecho citado da evidência anexada.
 */

import type { LeituraAurora } from "./ai/tipos";
import { dataCurta, dataComDia, diasUteisEntre, hora, pct } from "./datas";
import { adocao, aceite, prazos, type Fracao } from "./kpi";
import { FILA_ENGENHARIA, KPIS, PLANILHAS, TREINAMENTOS, type FonteId, type KpiId } from "./records";
import { PASSOS, evidenciaDecisiva, leituraAurora, situacaoBossa, type Sessao, type SituacaoBossa } from "./sessao";

type Voz = "joao" | "maria";

/** "{S}" vira "Você"/"João" em início de frase; "{s}" vira "você"/"João" no meio. */
function voz(texto: string, v: Voz): string {
  return texto.replaceAll("{S}", v === "joao" ? "Você" : "João").replaceAll("{s}", v === "joao" ? "você" : "João");
}

export interface Observacao {
  id: string;
  kpi: KpiId;
  quinzena: number;
  texto: string;
  fontes: FonteId[];
  /** Citação literal da evidência anexada, quando ela sustenta a observação. */
  citacao?: string;
}

/* ------------------------------------------------------------------ */
/* Quinzenas                                                           */
/* ------------------------------------------------------------------ */

export const QUINZENAS = [
  { q: 1, inicio: "2026-08-10", fim: "2026-08-21", aPartirDoPasso: 0 },
  { q: 2, inicio: "2026-08-24", fim: "2026-09-04", aPartirDoPasso: 1 },
  { q: 3, inicio: "2026-09-07", fim: "2026-09-18", aPartirDoPasso: 3 },
  { q: 4, inicio: "2026-09-21", fim: "2026-10-02", aPartirDoPasso: 4 },
  { q: 5, inicio: "2026-10-05", fim: "2026-10-16", aPartirDoPasso: 5 },
  { q: 6, inicio: "2026-10-19", fim: "2026-10-30", aPartirDoPasso: 6 },
];

/** Relatórios que a Maria já recebeu no passo atual. Cada um fecha na segunda sexta-feira da quinzena. */
export function quinzenasDisponiveis(passo: number): number[] {
  return QUINZENAS.filter((x) => passo >= x.aPartirDoPasso).map((x) => x.q);
}

/* ------------------------------------------------------------------ */
/* Comportamento observado                                             */
/* ------------------------------------------------------------------ */

const pA = PLANILHAS.aurora;
const pB = PLANILHAS.bossa;

function obsAurora(leitura: LeituraAurora): string {
  const base = `{S} pediu a planilha ao André na segunda, 24/08, já com o prazo, e voltou ao assunto na quarta.`;
  const emails = `Nos e-mails do projeto, essa explicação só aparece na quinta, às 14h05, depois do prazo.`;
  switch (leitura) {
    case "impacto_a_tempo":
      return `${base} O registro anexado mostra que, antes do prazo, {s} explicou ao André o que dependia da planilha. ${emails} O atraso do teste não veio de falta de aviso.`;
    case "impacto_sem_data":
      return `${base} O registro anexado mostra uma mensagem em que {s} explica ao André o que dependia do prazo, mas a data do envio não aparece. ${emails}`;
    case "so_prazo":
      return `${base} O registro anexado confirma que {s} reforçou o prazo, mas não mostra quando o André soube o que dependia dele. ${emails}`;
    default:
      return `${base} O que dependia do prazo só aparece no e-mail de quinta, às 14h05, duas horas depois do meio-dia combinado.`;
  }
}

/** O feedback privado ao João sobre a Aurora, conforme os registros disponíveis. */
export function feedbackAurora(leitura: LeituraAurora): { titulo: string; texto: string } {
  switch (leitura) {
    case "impacto_a_tempo":
      return {
        titulo: "Impacto explicado antes do prazo",
        texto:
          "Você explicou ao André, antes do prazo, o que dependia da planilha. Retiro a observação de que o impacto só apareceu depois do meio-dia de quinta: o atraso do teste não veio de falta de aviso seu. Fica um ponto menor: o aviso estava fora do e-mail do projeto, onde a Aurora e a ABC consultam o histórico.",
      };
    case "impacto_sem_data":
      return {
        titulo: "Impacto explicado, data do aviso não comprovada",
        texto:
          "O registro mostra que você explicou ao André o que dependia da planilha. A data do envio não aparece, então não posso afirmar que foi antes de quinta ao meio-dia. Reconheço a explicação e deixo o momento em aberto. Se tiver uma captura em que a data apareça, anexe.",
      };
    case "so_prazo":
      return {
        titulo: "Prazo reforçado, momento do aviso de impacto em aberto",
        texto:
          "O registro confirma que você reforçou o prazo com o André. Ele não mostra quando o André soube o que dependia do prazo. Reconheço o reforço e deixo esse ponto em aberto, sem concluir que o aviso faltou.",
      };
    default:
      return {
        titulo: "Prazo claro, impacto explicado depois do prazo",
        texto:
          "Você deixou o prazo claro desde segunda e voltou ao assunto na quarta. Pelos registros que eu leio, o André só soube o que dependia do prazo na quinta, às 14h05, duas horas depois do meio-dia combinado. Na próxima entrega parecida, diga isso já no primeiro pedido.",
      };
  }
}

/** Por que um registro não mudou a leitura. */
export const SEM_MUDANCA: Record<"fora_do_prazo" | "outro_cliente" | "sem_relacao" | "ilegivel" | "repetido", string> = {
  fora_do_prazo:
    "A mensagem é de depois do prazo de quinta, 27/08, às 12h. Ela não mostra que o André sabia a tempo o que dependia da planilha. A leitura anterior continua valendo.",
  outro_cliente: "O registro trata de outro cliente ou de outro projeto. Ele não diz nada sobre a planilha da Aurora. A leitura anterior continua valendo.",
  sem_relacao: "O registro não fala do prazo da planilha da Aurora nem do que dependia dele. A leitura anterior continua valendo.",
  ilegivel: "Não consegui ler o texto do arquivo. Envie uma captura mais nítida ou o e-mail em texto. A leitura anterior continua valendo.",
  repetido: "Este registro não acrescenta ao que já estava anexado. A leitura continua a mesma.",
};

export const NAO_MUDA_AURORA = "O teste da Aurora continua registrado em 02/09, dois dias úteis depois do combinado, e a Aurora segue com 3 de 4 marcos na data.";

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
      texto = `Em 14/09, {s} explicou ao Bruno o que dependia da planilha: a importação na sexta e o teste na segunda. Escreveu isso sem sugestão do agente. É o ponto levantado na Aurora, aplicado na entrega seguinte.`;
      break;
    case "com_apoio":
      texto = `Em 14/09, {s} explicou ao Bruno o que dependia da planilha: a importação na sexta e o teste na segunda. O primeiro rascunho não trazia essa explicação; ela entrou depois da revisão do agente.`;
      break;
    case "sugerido":
      texto = `Em 14/09, {s} enviou ao Bruno o e-mail com o prazo e o que dependia da planilha: a importação na sexta e o teste na segunda. O texto partiu de uma sugestão do agente.`;
      break;
    case "ausente":
      texto = `Em 14/09, {s} escreveu ao Bruno sobre a planilha. O e-mail enviado não explica o que dependia do prazo. É o mesmo ponto da Aurora.`;
      break;
  }
  if (env?.fatos.prazo === "incorreto") {
    texto += ` O e-mail cita ${env.fatos.data_citada ? `“${env.fatos.data_citada}”` : "outra data"} como prazo; o cronograma diz quinta, 17/09, às 12h.`;
  } else if (env?.fatos.prazo === "ausente") {
    texto += ` O e-mail não diz até quando a planilha deveria chegar.`;
  }
  return `${texto} ${fecho}`;
}

/** Todas as observações já registradas, da mais antiga para a mais recente. */
export function observacoes(s: Sessao, v: Voz): Observacao[] {
  const passo = s.passo;
  const leitura = leituraAurora(s);
  const decisiva = evidenciaDecisiva(s);
  const sit = situacaoBossa(s);
  const lista: Observacao[] = [];
  const add = (o: Omit<Observacao, "texto"> & { texto: string }) => lista.push({ ...o, texto: voz(o.texto, v) });

  add({
    id: "q1-prazos",
    kpi: "prazos",
    quinzena: 1,
    texto: "Na reunião de início da Aurora, {s} registrou no cronograma quem envia cada dado e em que data. A Aurora aceitou o cronograma em 14/08.",
    fontes: ["cronograma-aurora"],
  });
  add({
    id: "q1-aceite",
    kpi: "aceite",
    quinzena: 1,
    texto: "O desenho do fluxo de aprovação da Aurora foi aceito na primeira revisão, em 19/08.",
    fontes: ["entregas-aurora"],
  });
  add({
    id: "q2-prazos",
    kpi: "prazos",
    quinzena: 2,
    texto: obsAurora(leitura),
    fontes: decisiva ? ["emails-aurora", "evidencia-anexada", "cronograma-aurora"] : ["emails-aurora", "cronograma-aurora"],
    citacao: decisiva?.resposta.analise.trecho || undefined,
  });
  add({
    id: "q2-aceite",
    kpi: "aceite",
    quinzena: 2,
    texto: "O relatório de pedidos voltou em 26/08 porque faltava a coluna de centro de custo, que estava na ata de requisitos de 13/08. Não foi um pedido novo da Aurora. {S} corrigiu e a Aurora aceitou em 28/08.",
    fontes: ["entregas-aurora"],
  });

  const bossa = obsBossa(sit, s);
  if (bossa) {
    add({
      id: "q3-prazos",
      kpi: "prazos",
      quinzena: 3,
      texto: bossa,
      fontes: sit !== "nao_enviado" ? ["email-bossa-enviado", "cronograma-bossa"] : ["cronograma-bossa"],
    });
  }
  if (passo >= 3) {
    add({
      id: "q3-aceite",
      kpi: "aceite",
      quinzena: 3,
      texto: "O desenho do fluxo e o roteiro do teste da Bossa foram aceitos na primeira revisão.",
      fontes: ["entregas-bossa"],
    });
  }
  if (passo >= 4) {
    add({
      id: "q4-prazos",
      kpi: "prazos",
      quinzena: 4,
      texto: "O teste da Bossa aconteceu em 21/09 e o uso começou em 02/10, nas datas combinadas.",
      fontes: ["cronograma-bossa"],
    });
    add({
      id: "q4-aceite",
      kpi: "aceite",
      quinzena: 4,
      texto: "Antes de configurar o relatório da Bossa, {s} mandou ao Bruno uma linha de exemplo e pediu confirmação dos campos. O Financeiro pediu a data do pedido, que entrou antes da entrega. O relatório foi aceito na primeira revisão. Na Aurora, o mesmo relatório tinha voltado.",
      fontes: ["emails-bossa-relatorio", "entregas-bossa"],
    });
  }
  if (passo >= 5) {
    add({
      id: "q5-adocao",
      kpi: "adocao",
      quinzena: 5,
      texto: "{S} viu o uso baixo em 13/10, três dias antes de a medição fechar, e perguntou ao Bruno o que tinha acontecido. O agente não tinha avisado. O Bruno explicou que Operações e Comercial estavam em uma convenção no dia do treinamento, e {s} marcou uma segunda turma para 20/10.",
      fontes: ["emails-bossa-uso", "convite-treinamento", "uso-bossa"],
    });
  }
  if (passo >= 6) {
    add({
      id: "q6-adocao",
      kpi: "adocao",
      quinzena: 6,
      texto: `{S} conduziu a segunda turma (${TREINAMENTOS.segundo.presentes} de ${TREINAMENTOS.segundo.convidados} convidados presentes) e voltou a conferir o uso. O aumento veio depois do treinamento. Os dados não mostram quanto dele se deve ao treinamento.`,
      fontes: ["uso-bossa", "convite-treinamento"],
    });
  }
  return lista;
}

/* ------------------------------------------------------------------ */
/* Entradas do topo do painel do João                                  */
/* ------------------------------------------------------------------ */

export interface Entradas {
  contribuicao: string;
  foco: string;
  oportunidade: string;
}

export function entradasJoao(s: Sessao): Entradas {
  const leitura = leituraAurora(s);
  const sit = situacaoBossa(s);
  const focoAurora =
    leitura === "impacto_a_tempo"
      ? "Registrar no e-mail do projeto o aviso que você já dá por outros canais. Na Aurora, ele ficou fora do registro que o cliente e a ABC consultam."
      : leitura === "impacto_sem_data"
        ? "Dizer ao cliente o que depende do prazo no e-mail do projeto, onde a data fica registrada."
        : "Dizer ao cliente, já no primeiro pedido, o que depende do prazo.";

  switch (PASSOS[s.passo].id) {
    case "aurora":
    case "quinzena":
      return {
        contribuicao: "Na Aurora, 3 de 4 marcos na data combinada. O treinamento dos aprovadores aconteceu em 04/09, mesmo com o teste remarcado.",
        foco: focoAurora,
        oportunidade: "A Bossa começa em 08/09 e também depende de uma planilha de fornecedores. É a próxima entrega parecida com a da Aurora.",
      };
    case "bossa-prazo":
      return {
        contribuicao: "A Bossa aceitou o cronograma em 10/09, um dia antes do combinado.",
        foco: `O Bruno precisa enviar a planilha de fornecedores até ${dataComDia(pB.prazo)}, ao meio-dia.`,
        oportunidade: s.rascunho.enviado
          ? "E-mail enviado ao Bruno. A Engenharia importa na sexta e o teste é na segunda, 21/09."
          : "Escrever ao Bruno hoje, com o prazo e o que depende dele.",
      };
    case "bossa-teste":
      return {
        contribuicao: "O teste da Bossa aconteceu em 21/09, na data combinada. O pedido de exemplo chegou ao aprovador certo.",
        foco:
          sit === "independente"
            ? "Manter no primeiro e-mail o prazo e o que depende dele, como você fez com o Bruno."
            : sit === "com_apoio"
              ? "Explicar o que depende do prazo já no primeiro rascunho, antes da revisão."
              : sit === "sugerido"
                ? "Na próxima entrega parecida, escrever você mesmo o pedido com o prazo e o que depende dele. Na Bossa, o texto partiu da sugestão do agente."
                : focoAurora,
        oportunidade: "A Bossa começa a usar o sistema em 02/10.",
      };
    case "bossa-uso":
      return {
        contribuicao: "Na Bossa, 4 de 4 marcos na data e 3 de 3 entregas aceitas na primeira revisão.",
        foco: "Acompanhar quantas pessoas enviam um pedido de compra real nos primeiros 14 dias. Login não conta.",
        oportunidade: "A primeira medição de uso fecha em 16/10.",
      };
    case "adocao-1":
      return {
        contribuicao: "Você viu o uso baixo na Bossa antes de a medição fechar e descobriu a causa com o Bruno.",
        foco: "Conferir se quem perdeu o treinamento passa a enviar pedidos depois da turma de 20/10.",
        oportunidade: "A segunda medição fecha em 30/10.",
      };
    default:
      return {
        contribuicao: "Na Bossa, 41 das 50 pessoas habilitadas enviaram um pedido de compra real na segunda medição. Na primeira, eram 19.",
        foco:
          sit === "independente"
            ? "Manter no primeiro e-mail o prazo e o que depende dele."
            : sit === "sugerido"
              ? "Escrever sem a sugestão do agente o pedido com o prazo e o que depende dele."
              : "Explicar ao cliente o que depende do prazo já no primeiro e-mail, sem esperar a revisão.",
        oportunidade: s.decisao?.delegou
          ? "A Maria delegou a você a reunião inicial com Compras e Financeiro do próximo cliente. Ela revisa com você o plano que sair da reunião."
          : s.decisao
            ? "A Maria decidiu não delegar a reunião inicial agora. O agente volta ao assunto na próxima entrega comparável."
            : "A Maria está avaliando o que delegar a você no próximo cliente.",
      };
  }
}

/* ------------------------------------------------------------------ */
/* Relatório quinzenal da Maria                                        */
/* ------------------------------------------------------------------ */

export interface LinhaRelatorio {
  kpi: KpiId;
  nome: string;
  /** "3 de 4" */
  resultado: string;
  percentual: string | null;
  denominador: string;
  referencia: string;
  situacao: "abaixo" | "na_referencia" | "sem_medida";
  observacoes: Observacao[];
  semNovidade?: string;
}

export interface Relatorio {
  q: number;
  periodo: string;
  linhas: LinhaRelatorio[];
  contexto: { texto: string; fonte: FonteId } | null;
  temDecisao: boolean;
}

const situacao = (f: Fracao, meta: number): LinhaRelatorio["situacao"] => (f.valor >= meta ? "na_referencia" : "abaixo");

const partes = (por: Partial<Record<"aurora" | "bossa", Fracao>>, unidade: string) =>
  [por.aurora && `${por.aurora.den} da Aurora`, por.bossa && `${por.bossa.den} da Bossa`].filter(Boolean).join(" e ") + ` (${unidade})`;

export function relatorio(q: number, s: Sessao): Relatorio {
  const periodo = QUINZENAS[q - 1];
  const obs = observacoes(s, "maria").filter((o) => o.quinzena === q);
  const p = prazos(periodo.fim);
  const a = aceite(periodo.fim);
  const u = adocao(periodo.fim);
  const meta = (k: KpiId) => KPIS[k].metas.pleno;

  const linhaPrazos: LinhaRelatorio = {
    kpi: "prazos",
    nome: KPIS.prazos.nome,
    resultado: `${p.num} de ${p.den}`,
    percentual: pct(p.num, p.den),
    denominador: `${p.den} marcos já vencidos: ${partes(p.porCliente, "datas combinadas com o cliente")}`,
    referencia: `Referência para pleno: ${meta("prazos")}%`,
    situacao: situacao(p, meta("prazos")),
    observacoes: obs.filter((o) => o.kpi === "prazos"),
    semNovidade: "Nenhum marco venceu nesta quinzena.",
  };
  const linhaAceite: LinhaRelatorio = {
    kpi: "aceite",
    nome: KPIS.aceite.nome,
    resultado: `${a.num} de ${a.den}`,
    percentual: pct(a.num, a.den),
    denominador: `${a.den} entregas revisadas: ${partes(a.porCliente, "o que o cliente conferiu")}`,
    referencia: `Referência para pleno: ${meta("aceite")}%`,
    situacao: situacao(a, meta("aceite")),
    observacoes: obs.filter((o) => o.kpi === "aceite"),
    semNovidade: "Nenhuma entrega foi revisada nesta quinzena.",
  };
  const linhaAdocao: LinhaRelatorio =
    u.estado === "medido"
      ? {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: `${u.atual.num} de ${u.atual.den}`,
          percentual:
            pct(u.atual.num, u.atual.den) + (u.variacaoPontos !== null ? ` (${u.variacaoPontos > 0 ? "+" : ""}${String(u.variacaoPontos).replace(".", ",")} p.p.)` : ""),
          denominador: `50 pessoas habilitadas na Bossa, medição de ${dataCurta(u.atual.inicio)} a ${dataCurta(u.atual.fim)}`,
          referencia: `Referência da Bossa, para todos os níveis: ${meta("adocao")}%`,
          situacao: situacao(u.atual, meta("adocao")),
          observacoes: obs.filter((o) => o.kpi === "adocao"),
        }
      : {
          kpi: "adocao",
          nome: KPIS.adocao.nome,
          resultado: u.estado === "aguardando" ? "Aguardando início do uso" : "Medição em andamento",
          percentual: null,
          denominador:
            u.estado === "aguardando"
              ? "Nenhum cliente do João começou a usar o sistema ainda."
              : `A Bossa começou a usar em 02/10. A primeira medição de 14 dias fecha em ${dataCurta(u.fechaEm)}.`,
          referencia: `Referência da Bossa, para todos os níveis: ${meta("adocao")}%`,
          situacao: "sem_medida",
          observacoes: [],
        };

  return {
    q,
    periodo: `${dataCurta(periodo.inicio)} a ${dataCurta(periodo.fim)}`,
    linhas: [linhaPrazos, linhaAceite, linhaAdocao],
    contexto: q === 2 ? { texto: FILA_ENGENHARIA.texto, fonte: "fila-engenharia" } : null,
    temDecisao: q === 6,
  };
}

/* ------------------------------------------------------------------ */
/* Decisão da Maria                                                    */
/* ------------------------------------------------------------------ */

export interface Decisao {
  proposta: string;
  porQue: { texto: string; fontes: FonteId[] }[];
  revisao: string;
  atencao: string | null;
  limite: string;
}

export function decisao(s: Sessao): Decisao {
  const sit = situacaoBossa(s);
  const ponto: Record<Exclude<SituacaoBossa, "pendente">, string> = {
    independente: "Na Bossa, explicou ao Bruno o que dependia do prazo sem apoio do agente. Era o ponto levantado na Aurora.",
    com_apoio: "Na Bossa, o e-mail ao Bruno explicou o que dependia do prazo depois da revisão do agente. O primeiro rascunho não trazia a explicação.",
    sugerido: "Na Bossa, o e-mail ao Bruno explicou o que dependia do prazo. O texto partiu de uma sugestão do agente.",
    ausente: "Na Bossa, o e-mail ao Bruno ainda não explicava o que dependia do prazo. O ponto da Aurora continua aberto.",
    nao_enviado: "Não há e-mail do João ao Bruno sobre a planilha. O prazo foi cumprido mesmo assim, e o ponto da Aurora não pôde ser observado.",
  };
  return {
    proposta: "Delegar ao João a reunião inicial com Compras e Financeiro do próximo cliente.",
    porQue: [
      { texto: "Na Bossa, 4 de 4 marcos na data e 3 de 3 entregas aceitas na primeira revisão.", fontes: ["cronograma-bossa", "entregas-bossa"] },
      {
        texto: "Investigou o uso baixo por conta própria. Depois da segunda turma, o uso foi de 19 para 41 das 50 pessoas habilitadas.",
        fontes: ["emails-bossa-uso", "uso-bossa"],
      },
      { texto: ponto[sit === "pendente" ? "nao_enviado" : sit], fontes: s.rascunho.enviado ? ["email-bossa-enviado"] : ["cronograma-bossa"] },
    ],
    revisao:
      "Você revisa com ele o primeiro entregável: um plano que diga quem fornece os dados, quem aprova os pedidos de compra, que teste cada área vai fazer e as datas que Compras e Financeiro aceitaram.",
    atencao:
      sit === "independente"
        ? null
        : "Na revisão, veja se o plano diz a cada área o que depende de cada data. É o ponto em que o João ainda precisou de apoio ou não foi observado.",
    limite: "É uma oportunidade de desenvolvimento. Promoção e remuneração continuam no processo formal, com decisão sua e do RH.",
  };
}

/* ------------------------------------------------------------------ */
/* Como um piloto mediria o resultado                                  */
/* ------------------------------------------------------------------ */

export const FEEDBACK_AURORA_EM = "2026-09-03T09:02";

export function medidasPiloto(s: Sessao): { tempo: string; aplicou: string } {
  const dias = diasUteisEntre(pA.testeRealizado, FEEDBACK_AURORA_EM);
  const sit = situacaoBossa(s);
  const aplicou: Record<SituacaoBossa, string> = {
    pendente: "Ainda não observado: a próxima entrega comparável é a planilha da Bossa, em 17/09.",
    independente: "Sim, sem apoio. Na Bossa, o e-mail do João já explicava o que dependia do prazo.",
    com_apoio: "Sim, com apoio. Na Bossa, a explicação entrou depois da revisão do agente.",
    sugerido: "Sim, com apoio. Na Bossa, o e-mail enviado partiu da sugestão do agente.",
    ausente: "Não. Na Bossa, o e-mail enviado não explicava o que dependia do prazo.",
    nao_enviado: "Não observado. Não houve e-mail do João ao Bruno sobre a planilha.",
  };
  return {
    tempo: `${dias} dia útil entre o teste da Aurora (${dataCurta(pA.testeRealizado)}) e o feedback privado (${dataCurta(FEEDBACK_AURORA_EM)}). No ciclo semestral, a mesma conversa esperaria a próxima avaliação.`,
    aplicou: aplicou[sit],
  };
}
