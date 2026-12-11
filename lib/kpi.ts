import { ENTREGAS, HABILITADOS_BOSSA, JANELAS_USO, KPIS, MARCOS, PESSOAS, type Cliente, type Entrega, type JanelaUso, type Marco } from "./records";
import { valorPct } from "./datas";

export interface Fracao {
  num: number;
  den: number;
  valor: number; // percentual com uma casa
}

const fracao = (num: number, den: number): Fracao => ({ num, den, valor: valorPct(num, den) });

export interface ResultadoPrazos extends Fracao {
  marcos: (Marco & { naData: boolean })[];
  porCliente: Partial<Record<Cliente, Fracao>>;
  /** Menor número de marcos vencidos em que um único atraso ainda permite atingir a meta do nível. */
  minimoParaMeta: number;
}

/** Marcos já vencidos na data de referência e quantos foram concluídos na data original. */
export function prazos(ate: string): ResultadoPrazos {
  const vencidos = MARCOS.filter((m) => m.combinado <= ate).map((m) => ({
    ...m,
    naData: m.realizado <= m.combinado && m.realizado <= ate,
  }));
  const porCliente: Partial<Record<Cliente, Fracao>> = {};
  for (const c of ["aurora", "bossa"] as Cliente[]) {
    const doCliente = vencidos.filter((m) => m.cliente === c);
    if (doCliente.length) porCliente[c] = fracao(doCliente.filter((m) => m.naData).length, doCliente.length);
  }
  const meta = KPIS.prazos.metas[PESSOAS.joao.nivel];
  return {
    ...fracao(vencidos.filter((m) => m.naData).length, vencidos.length),
    marcos: vencidos,
    porCliente,
    minimoParaMeta: Math.ceil(100 / (100 - meta)),
  };
}

export interface ResultadoAceite extends Fracao {
  entregas: Entrega[];
  porCliente: Partial<Record<Cliente, Fracao>>;
}

/** Entregas já revisadas pelo cliente e quantas foram aceitas na primeira revisão. */
export function aceite(ate: string): ResultadoAceite {
  const revisadas = ENTREGAS.filter((e) => e.revisao <= ate);
  const porCliente: Partial<Record<Cliente, Fracao>> = {};
  for (const c of ["aurora", "bossa"] as Cliente[]) {
    const doCliente = revisadas.filter((e) => e.cliente === c);
    if (doCliente.length) porCliente[c] = fracao(doCliente.filter((e) => e.aceitaNaPrimeira).length, doCliente.length);
  }
  return { ...fracao(revisadas.filter((e) => e.aceitaNaPrimeira).length, revisadas.length), entregas: revisadas, porCliente };
}

export type ResultadoAdocao =
  | { estado: "aguardando" }
  | { estado: "medindo"; fechaEm: string }
  | { estado: "medido"; janelas: (JanelaUso & Fracao)[]; atual: JanelaUso & Fracao; variacaoPontos: number | null };

export const INICIO_USO_BOSSA = MARCOS.find((m) => m.id === "b-m4")!.realizado;

/** Pessoas habilitadas que enviaram ao menos um pedido real em cada janela de 14 dias já fechada. */
export function adocao(ate: string): ResultadoAdocao {
  if (ate < INICIO_USO_BOSSA) return { estado: "aguardando" };
  const fechadas = JANELAS_USO.filter((j) => j.fim <= ate).map((j) => ({ ...j, ...fracao(j.enviaramPedido, HABILITADOS_BOSSA) }));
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
