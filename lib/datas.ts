/**
 * Datas da demonstração são tratadas em UTC para não depender do fuso do visitante.
 * Toda data mostrada ao visitante segue o padrão DD/Mmm (27/Ago); as horas, 12h ou 14h05.
 */

import { INICIO_SEMANA_1 } from "./records";

const DIAS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
const DIAS_LONGOS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
const MESES_ABREV = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

export function paraData(iso: string): Date {
  const [d, h] = iso.split("T");
  const [y, m, dia] = d.split("-").map(Number);
  const [hh, mm] = h ? h.split(":").map(Number) : [0, 0];
  return new Date(Date.UTC(y, m - 1, dia, hh, mm));
}

const dois = (n: number) => String(n).padStart(2, "0");

/** "27/Ago" */
export function dataCurta(iso: string): string {
  const d = paraData(iso);
  return `${dois(d.getUTCDate())}/${MESES_ABREV[d.getUTCMonth()]}`;
}

/** "quinta" */
export function diaSemana(iso: string): string {
  return DIAS[paraData(iso).getUTCDay()];
}

/** "quinta, 27/Ago" */
export function dataComDia(iso: string): string {
  return `${diaSemana(iso)}, ${dataCurta(iso)}`;
}

/** "quinta-feira" */
export function diaSemanaLongo(iso: string): string {
  return DIAS_LONGOS[paraData(iso).getUTCDay()];
}

/** "quinta-feira, 27/Ago" */
export function dataLonga(iso: string): string {
  return `${diaSemanaLongo(iso)}, ${dataCurta(iso)}`;
}

/** "Quinta-feira, 27/Ago" (início de frase ou cabeçalho) */
export function dataLongaMaiuscula(iso: string): string {
  const s = dataLonga(iso);
  return s[0].toUpperCase() + s.slice(1);
}

/** "12h", "09h10" ou "14h05" */
export function hora(iso: string): string {
  const d = paraData(iso);
  const m = d.getUTCMinutes();
  return `${m ? dois(d.getUTCHours()) : d.getUTCHours()}h${m ? dois(m) : ""}`;
}

/** "quinta, 27/Ago, às 14h05" */
export function dataHora(iso: string): string {
  return `${dataComDia(iso)}, às ${hora(iso)}`;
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

/**
 * Percentual como aparece nas telas, em número inteiro: 12/13 vira 92%. A comparação
 * com as referências usa o valor exato (`valorPct`), nunca o arredondado.
 */
export function pct(num: number, den: number): string {
  if (!den) return "—";
  return `${Math.round((num / den) * 100)}%`;
}

export function valorPct(num: number, den: number): number {
  return den ? Math.round((num / den) * 1000) / 10 : 0;
}

/** "+44 p.p." */
export function pontos(v: number): string {
  return `${v > 0 ? "+" : ""}${String(v).replace(".", ",")} p.p.`;
}
