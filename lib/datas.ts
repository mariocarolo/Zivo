/** Datas da demonstração são tratadas em UTC para não depender do fuso do visitante. */

import { INICIO_SEMANA_1 } from "./records";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_LONGOS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

export function paraData(iso: string): Date {
  const [d, h] = iso.split("T");
  const [y, m, dia] = d.split("-").map(Number);
  const [hh, mm] = h ? h.split(":").map(Number) : [0, 0];
  return new Date(Date.UTC(y, m - 1, dia, hh, mm));
}

const dois = (n: number) => String(n).padStart(2, "0");

/** "27/08" */
export function dataCurta(iso: string): string {
  const d = paraData(iso);
  return `${dois(d.getUTCDate())}/${dois(d.getUTCMonth() + 1)}`;
}

/** "quinta" */
export function diaSemana(iso: string): string {
  return DIAS[paraData(iso).getUTCDay()];
}

/** "quinta, 27/08" */
export function dataComDia(iso: string): string {
  return `${diaSemana(iso)}, ${dataCurta(iso)}`;
}

const MESES_ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

/** "02/Set" */
export function diaMes(iso: string): string {
  const d = paraData(iso);
  return `${dois(d.getUTCDate())}/${MESES_ABREV[d.getUTCMonth()]}`;
}

/** "quarta-feira" */
export function diaSemanaLongo(iso: string): string {
  return DIAS_LONGOS[paraData(iso).getUTCDay()];
}

/** "quarta-feira, 02/Set" */
export function diaLongoMes(iso: string): string {
  return `${DIAS_LONGOS[paraData(iso).getUTCDay()]}, ${diaMes(iso)}`;
}

/** "12h", "09h10" ou "14h05" */
export function hora(iso: string): string {
  const d = paraData(iso);
  const m = d.getUTCMinutes();
  return `${m ? dois(d.getUTCHours()) : d.getUTCHours()}h${m ? dois(m) : ""}`;
}

/** "quinta, 27/08, 14h05" */
export function dataHora(iso: string): string {
  return `${dataComDia(iso)}, ${hora(iso)}`;
}

/** "Quinta-feira, 27 de agosto" (separador de dia no Slack) */
export function dataExtensa(iso: string): string {
  const d = paraData(iso);
  const s = `${DIAS_LONGOS[d.getUTCDay()]}, ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
  return s[0].toUpperCase() + s.slice(1);
}

/** "27 de agosto de 2026" */
export function dataPorExtenso(iso: string): string {
  const d = paraData(iso);
  return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
}

/** "14:05" (relógio de mensagem) */
export function relogio(iso: string): string {
  const d = paraData(iso);
  return `${dois(d.getUTCHours())}:${dois(d.getUTCMinutes())}`;
}

/** Semana da demonstração (1 a 12) em que a data cai. */
export function semanaDe(iso: string): number {
  const ms = paraData(iso.split("T")[0]).getTime() - paraData(INICIO_SEMANA_1).getTime();
  return Math.floor(ms / (7 * 86400000)) + 1;
}

/** Dias úteis entre duas datas (segunda a sexta), sem contar a primeira. */
export function diasUteisEntre(de: string, ate: string): number {
  const fim = paraData(ate.split("T")[0]).getTime();
  let n = 0;
  const d = paraData(de.split("T")[0]);
  while (d.getTime() < fim) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dia = d.getUTCDay();
    if (dia !== 0 && dia !== 6) n++;
  }
  return n;
}

/** Percentual em formato brasileiro, com no máximo uma casa: 75%, 87,5%, 66,7%. */
export function pct(num: number, den: number): string {
  if (!den) return "—";
  const v = Math.round((num / den) * 1000) / 10;
  return `${String(v).replace(".", ",")}%`;
}

export function valorPct(num: number, den: number): number {
  return den ? Math.round((num / den) * 1000) / 10 : 0;
}
