/**
 * Fatos do Cliente A, em um só lugar.
 *
 * Tudo o que qualquer tela ou chamada de IA diz sobre o Cliente A depois da leitura
 * do registro sai daqui. A leitura aceita (derivada por regra em código) vira um
 * conjunto de fatos estruturados; as frases sobre o Cliente A são texto fixo
 * escolhido por esses fatos, nunca texto livre do modelo.
 *
 * Distinções que este arquivo preserva:
 *  - não ter registro de um aviso não é o mesmo que o aviso não ter existido;
 *  - aviso fora do e-mail do projeto não é o mesmo que aviso ausente;
 *  - resultado observado (o teste atrasou) não é causa comprovada.
 */

import type { LeituraCasoA } from "./ai/tipos";
import { leituraCasoA, type Sessao } from "./sessao";

export interface FatosClienteA {
  leitura: LeituraCasoA;
  /** O aviso das consequências do atraso, antes do prazo, está estabelecido pelos registros? */
  avisoAntesDoPrazo: "confirmado" | "sem_data" | "nao_confirmado";
  /** Há registro de que o prazo foi informado e reforçado antes de vencer (e-mails do projeto). */
  prazoInformado: true;
  /** O e-mail do projeto trouxe a explicação das consequências antes do prazo? Não: só às 14h05 de quinta. */
  explicacaoNoEmailDoProjetoAntesDoPrazo: false;
  /** De onde vem o que se sabe além dos e-mails do projeto. */
  origemDoRegistro: "registro_apresentado_pelo_colaborador" | null;
  /** O que aconteceu, sem atribuir causa. */
  resultado: "teste_dois_dias_uteis_depois";
  /** Outros quatro projetos aguardavam importação na mesma semana. */
  filaDaEngenharia: true;
  /** Os registros não estabelecem o que causou o atraso. */
  causalidadeEstabelecida: false;
}

export function fatosDaLeitura(leitura: LeituraCasoA): FatosClienteA {
  const aviso = leitura === "impacto_a_tempo" ? "confirmado" : leitura === "impacto_sem_data" ? "sem_data" : "nao_confirmado";
  return {
    leitura,
    avisoAntesDoPrazo: aviso,
    prazoInformado: true,
    explicacaoNoEmailDoProjetoAntesDoPrazo: false,
    origemDoRegistro: leitura === "inicial" ? null : "registro_apresentado_pelo_colaborador",
    resultado: "teste_dois_dias_uteis_depois",
    filaDaEngenharia: true,
    causalidadeEstabelecida: false,
  };
}

export const fatosClienteA = (s: Pick<Sessao, "evidencias" | "passo">): FatosClienteA => fatosDaLeitura(leituraCasoA(s));

/* ------------------------------------------------------------------ */
/* Frases fixas, escolhidas pelos fatos                                */
/* ------------------------------------------------------------------ */

export const ATRASO_DO_TESTE = "Teste do Cliente A realizado dois dias úteis depois do previsto.";

/** O que o João ouve como orientação, conforme o que os registros mostram. */
export function orientacao(f: FatosClienteA): "formalizar" | "primeiro_email" {
  return f.avisoAntesDoPrazo === "nao_confirmado" ? "primeiro_email" : "formalizar";
}

/**
 * O resumo profissional que a Maria lê. É um texto verificado por regra: sem citação,
 * sem imagem e sem o conteúdo da conversa pessoal do João.
 */
export function resumoParaMaria(f: FatosClienteA): string {
  const formalizar = "João recebeu a orientação de formalizar as comunicações relevantes com clientes por e-mail.";
  const primeiro = "João recebeu a orientação de explicar, já no primeiro e-mail, o que depende do prazo.";
  switch (f.leitura) {
    case "impacto_a_tempo":
      return `${ATRASO_DO_TESTE} Há evidência de que João avisou o cliente antes do prazo, porém fora do e-mail. ${formalizar}`;
    case "impacto_sem_data":
      return `${ATRASO_DO_TESTE} João apresentou um registro em que explica ao cliente o que dependia do prazo, fora do e-mail. A data do envio não aparece, então não é possível afirmar que foi antes do prazo. ${formalizar}`;
    case "so_prazo":
      return `${ATRASO_DO_TESTE} João informou e reforçou o prazo ao cliente. Os registros não mostram quando as consequências de um eventual atraso foram comunicadas. ${primeiro}`;
    default:
      return `${ATRASO_DO_TESTE} Nos e-mails do projeto, a explicação das consequências de um eventual atraso só aparece depois do prazo. Não há registro de aviso anterior, o que não permite concluir que ele não aconteceu. ${primeiro}`;
  }
}

/** Rótulo curto que acompanha o resumo quando ele se apoia em um registro trazido pelo João. */
export const ROTULO_DO_REGISTRO = "Registro apresentado pelo colaborador.";

/** O que os registros permitem e não permitem dizer sobre a causa do atraso. */
export const SEM_CAUSA =
  "Os registros mostram o que aconteceu, não a causa. A planilha chegou depois do prazo e a Engenharia tinha outros quatro projetos na fila na mesma semana.";

/** Os mesmos fatos, em texto, para o modelo que revisa o e-mail do Cliente B. */
export function fatosParaModelo(f: FatosClienteA): string {
  const aviso = {
    confirmado: "confirmado por um registro apresentado pelo João, com data anterior ao prazo",
    sem_data: "há um registro apresentado pelo João com a explicação, mas sem data comprovada",
    nao_confirmado: "não confirmado: não há registro; isso não significa que o aviso não aconteceu",
  }[f.avisoAntesDoPrazo];
  return [
    `- prazo_informado_ao_cliente_antes_de_vencer: sim (e-mails do projeto)`,
    `- aviso_das_consequencias_antes_do_prazo: ${aviso}`,
    `- canal_do_aviso: ${f.avisoAntesDoPrazo === "nao_confirmado" ? "nenhum registro" : "fora do e-mail do projeto (registro apresentado pelo colaborador, não verificado nos sistemas da empresa)"}`,
    `- explicacao_no_email_do_projeto_antes_do_prazo: não (só aparece depois do prazo)`,
    `- resultado: o teste do Cliente A aconteceu dois dias úteis depois do previsto`,
    `- capacidade_da_engenharia: outros quatro projetos aguardavam importação na mesma semana`,
    `- causa_do_atraso: não estabelecida pelos registros`,
  ].join("\n");
}
