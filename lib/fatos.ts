/**
 * Fatos da Aurora, em um só lugar.
 *
 * Tudo o que qualquer tela ou chamada de IA diz sobre a Aurora depois da leitura
 * do registro sai daqui. A leitura aceita (derivada por regra em código) vira um
 * conjunto de fatos estruturados; as frases sobre a Aurora são texto fixo escolhido
 * por esses fatos, nunca texto livre do modelo.
 *
 * Distinções que este arquivo preserva:
 *  - não ter registro de um aviso não é o mesmo que o aviso não ter existido;
 *  - aviso fora do canal oficial não é o mesmo que aviso ausente;
 *  - resultado observado (o teste atrasou) não é causa comprovada.
 */

import type { LeituraAurora } from "./ai/tipos";
import { leituraAurora, leituraContestada, type Sessao } from "./sessao";

export interface FatosAurora {
  leitura: LeituraAurora;
  /** O aviso das consequências do atraso, antes do prazo, está estabelecido pelos registros? */
  avisoAntesDoPrazo: "confirmado" | "sem_data" | "nao_confirmado";
  /** Há registro de que o prazo foi informado e reforçado antes de vencer (e-mails do projeto). */
  prazoInformado: true;
  /** O e-mail do projeto trouxe a explicação das consequências antes do prazo? Não: só às 14h05 de quinta. */
  explicacaoNoEmailDoProjetoAntesDoPrazo: false;
  /** De onde vem o que se sabe sobre o aviso. */
  origemDoAviso: "registro_enviado_pelo_colaborador" | null;
  /** O que aconteceu, sem atribuir causa. */
  resultado: "teste_dois_dias_uteis_depois";
  /** Outros quatro projetos aguardavam importação na mesma semana. */
  filaDaEngenharia: true;
  /** Os registros não estabelecem o que causou o atraso. */
  causalidadeEstabelecida: false;
  /** O João sinalizou que discorda da interpretação. */
  contestada: boolean;
}

export function fatosDaLeitura(leitura: LeituraAurora, contestada = false): FatosAurora {
  const aviso = leitura === "impacto_a_tempo" ? "confirmado" : leitura === "impacto_sem_data" ? "sem_data" : "nao_confirmado";
  return {
    leitura,
    avisoAntesDoPrazo: aviso,
    prazoInformado: true,
    explicacaoNoEmailDoProjetoAntesDoPrazo: false,
    origemDoAviso: aviso === "nao_confirmado" ? null : "registro_enviado_pelo_colaborador",
    resultado: "teste_dois_dias_uteis_depois",
    filaDaEngenharia: true,
    causalidadeEstabelecida: false,
    contestada,
  };
}

export const fatosAurora = (s: Pick<Sessao, "evidencias" | "passo" | "contestada">): FatosAurora => fatosDaLeitura(leituraAurora(s), leituraContestada(s));

/* ------------------------------------------------------------------ */
/* Frases fixas, escolhidas pelos fatos                                */
/* ------------------------------------------------------------------ */

/** O que a Aurora ensina para a Bossa. Usada na conversa do João e ao lado da revisão do e-mail. */
export function auroraParaBossa(f: FatosAurora): string {
  switch (f.avisoAntesDoPrazo) {
    case "confirmado":
      return "Na Aurora, você explicou antecipadamente as consequências do atraso, por um canal fora do e-mail do projeto. Na Bossa, vale deixar essa dependência registrada desde o primeiro e-mail do projeto.";
    case "sem_data":
      return "Na Aurora, o registro que você anexou mostra a explicação das consequências do atraso, mas sem data visível. Na Bossa, vale deixar essa dependência no e-mail do projeto, onde a data fica registrada.";
    default:
      return "Nos registros disponíveis da Aurora, não foi possível confirmar que as consequências do atraso foram comunicadas antes do prazo. Na Bossa, vale explicar essa dependência já no primeiro e-mail do projeto.";
  }
}

/** A mesma informação, sem a recomendação, para retomar o assunto depois do envio. */
export function auroraEmUmaFrase(f: FatosAurora): string {
  switch (f.avisoAntesDoPrazo) {
    case "confirmado":
      return "Na Aurora, o seu aviso ao cliente aconteceu antes do prazo, fora do e-mail do projeto.";
    case "sem_data":
      return "Na Aurora, o registro anexado mostra o seu aviso ao cliente, sem data visível.";
    default:
      return "Nos registros disponíveis da Aurora, não foi possível confirmar o aviso das consequências antes do prazo.";
  }
}

/**
 * O que a Maria lê sobre o registro. É um resumo verificado por regra: sem citação,
 * sem imagem e sem o texto da conversa pessoal do João.
 */
export function resumoParaMaria(f: FatosAurora): string {
  let texto: string;
  switch (f.leitura) {
    case "impacto_a_tempo":
      texto =
        "João apresentou evidência de que comunicou ao cliente, antes do prazo, as consequências de um eventual atraso. A comunicação ocorreu fora do canal oficial do projeto.";
      break;
    case "impacto_sem_data":
      texto =
        "João apresentou um registro em que explica ao cliente as consequências de um eventual atraso. A data do envio não aparece no registro, então não é possível afirmar que foi antes do prazo. A comunicação ocorreu fora do canal oficial do projeto.";
      break;
    case "so_prazo":
      texto =
        "João apresentou um registro que confirma o reforço do prazo com o cliente. O registro não mostra quando as consequências de um eventual atraso foram comunicadas.";
      break;
    default:
      texto =
        "Nos registros do projeto, a explicação das consequências de um eventual atraso só aparece depois do prazo. Não há registro de aviso anterior; isso não permite concluir que ele não aconteceu.";
  }
  if (f.contestada) texto += " João sinalizou que discorda desta interpretação. O ponto fica em aberto até vocês conversarem.";
  return texto;
}

/** Aviso que acompanha o resumo sempre que ele se apoia em um registro enviado pelo João. */
export const ORIGEM_DO_REGISTRO =
  "Registro enviado pelo João, não verificado nos sistemas da empresa. O agente leu o conteúdo; não tem como autenticar remetente, destinatário nem entrega.";

/** O que os registros permitem e não permitem dizer sobre a causa do atraso. */
export const SEM_CAUSA =
  "Os registros mostram o que aconteceu (o teste foi dois dias úteis depois do combinado), mas não estabelecem a causa. A planilha chegou depois do prazo e a Engenharia tinha outros quatro projetos na fila na mesma semana.";

/** Os mesmos fatos, em texto, para o modelo que revisa o e-mail da Bossa. */
export function fatosParaModelo(f: FatosAurora): string {
  const aviso = {
    confirmado: "confirmado por um registro enviado pelo João, com data anterior ao prazo",
    sem_data: "há um registro enviado pelo João com a explicação, mas sem data comprovada",
    nao_confirmado: "não confirmado: não há registro; isso não significa que o aviso não aconteceu",
  }[f.avisoAntesDoPrazo];
  return [
    `- prazo_informado_ao_cliente_antes_de_vencer: sim (e-mails do projeto)`,
    `- aviso_das_consequencias_antes_do_prazo: ${aviso}`,
    `- canal_do_aviso: ${f.origemDoAviso ? "fora do e-mail do projeto (registro enviado pelo colaborador, não verificado nos sistemas da empresa)" : "nenhum registro"}`,
    `- explicacao_no_email_do_projeto_antes_do_prazo: não (só aparece depois do prazo)`,
    `- resultado: o teste da Aurora aconteceu dois dias úteis depois do combinado`,
    `- capacidade_da_engenharia: outros quatro projetos aguardavam importação na mesma semana`,
    `- causa_do_atraso: não estabelecida pelos registros`,
  ].join("\n");
}
