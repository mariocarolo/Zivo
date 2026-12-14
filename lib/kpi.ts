import { ETAPAS, HABILITADOS_CLIENTE_B, INICIO_USO_CLIENTE_B, JANELAS_USO, KPIS, prazoDaEtapa, type Cliente, type Etapa, type JanelaUso, type KpiId, type Nivel } from "./records";
import { valorPct } from "./datas";

export interface Fracao {
  num: number;
  den: number;
  valor: number; // percentual com uma casa
}

const fracao = (num: number, den: number): Fracao => ({ num, den, valor: valorPct(num, den) });

const NIVEIS_DESC: Nivel[] = ["senior", "pleno", "junior"];

/** A referência de senioridade mais alta que o resultado alcança. "abaixo": nenhuma. Usa o valor exato, não o arredondado da tela. */
export const nivelAlcancado = (valor: number, k: KpiId): Nivel | "abaixo" => NIVEIS_DESC.find((n) => valor >= KPIS[k].metas[n]) ?? "abaixo";

export interface ResultadoPrazos extends Fracao {
  etapas: (Etapa & { noPrazo: boolean })[];
  porCliente: Partial<Record<Cliente, Fracao>>;
}

/**
 * Gestão de Prazos: etapas cujo prazo já venceu na data de referência e quantas
 * foram concluídas dentro dele. O prazo é a data original ou uma nova data acordada
 * com o cliente; uma remarcação fora do padrão fica registrada e não muda a conta.
 */
export function prazos(ate: string, etapas: Etapa[] = ETAPAS): ResultadoPrazos {
  const vencidas = etapas
    .filter((e) => prazoDaEtapa(e) <= ate)
    .map((e) => ({ ...e, noPrazo: e.realizado <= prazoDaEtapa(e) && e.realizado <= ate }));
  const porCliente: Partial<Record<Cliente, Fracao>> = {};
  for (const c of ["a", "b"] as Cliente[]) {
    const doCliente = vencidas.filter((e) => e.cliente === c);
    if (doCliente.length) porCliente[c] = fracao(doCliente.filter((e) => e.noPrazo).length, doCliente.length);
  }
  return { ...fracao(vencidas.filter((e) => e.noPrazo).length, vencidas.length), etapas: vencidas, porCliente };
}

export type ResultadoAdocao =
  | { estado: "aguardando" }
  | { estado: "medindo"; fechaEm: string }
  | { estado: "medido"; janelas: (JanelaUso & Fracao)[]; atual: JanelaUso & Fracao; variacaoPontos: number | null };

/** Adoção do Cliente: pessoas habilitadas que enviaram ao menos um pedido real em cada janela de 14 dias já fechada. */
export function adocao(ate: string): ResultadoAdocao {
  if (ate < INICIO_USO_CLIENTE_B) return { estado: "aguardando" };
  const fechadas = JANELAS_USO.filter((j) => j.fim <= ate).map((j) => ({ ...j, ...fracao(j.enviaramPedido, HABILITADOS_CLIENTE_B) }));
  if (!fechadas.length) return { estado: "medindo", fechaEm: JANELAS_USO[0].fim };
  const atual = fechadas[fechadas.length - 1];
  const anterior = fechadas.length > 1 ? fechadas[fechadas.length - 2] : null;
  return {
    estado: "medido",
    janelas: fechadas,
    atual,
    variacaoPontos: anterior ? Math.round((atual.valor - anterior.valor) * 10) / 10 : null,
  };
}
