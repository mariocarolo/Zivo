import { diffArrays, diffWordsWithSpace } from "diff";

export interface Parte {
  tipo: "igual" | "sai" | "entra";
  texto: string;
}

/** Divide em frases, mantendo o espaço ou a quebra de linha que vem depois de cada uma. */
function frases(texto: string): string[] {
  return texto.match(/[^.!?\n]+[.!?]*\s*|\n+/g) ?? [];
}

const palavras = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

/** Parcela das palavras em comum entre duas frases (0 a 1). */
function semelhanca(a: string, b: string): number {
  const pa = palavras(a);
  const pb = new Set(palavras(b));
  if (!pa.length || !pb.size) return 0;
  const comuns = pa.filter((p) => pb.has(p)).length;
  return (2 * comuns) / (pa.length + pb.size);
}

/**
 * Diferenças entre o texto do João e o e-mail proposto, pensadas para leitura:
 * compara frase a frase. Uma frase ajustada mostra as palavras que mudaram;
 * uma frase trocada por outra aparece inteira como "sai" e "entra", em vez de
 * virar um mosaico de palavras soltas.
 */
export function diferencas(antes: string, depois: string): Parte[] {
  const blocos = diffArrays(frases(antes), frases(depois));
  const saida: Parte[] = [];
  const por = (tipo: Parte["tipo"], texto: string) => {
    if (!texto) return;
    const ultima = saida[saida.length - 1];
    if (ultima && ultima.tipo === tipo) ultima.texto += texto;
    else saida.push({ tipo, texto });
  };

  for (let i = 0; i < blocos.length; i++) {
    const b = blocos[i];
    const proximo = blocos[i + 1];
    if (b.removed && proximo?.added && b.value.length === proximo.value.length) {
      // Mesma quantidade de frases dos dois lados: compara par a par.
      b.value.forEach((frase, k) => {
        const nova = proximo.value[k];
        if (semelhanca(frase, nova) >= 0.5) {
          for (const p of diffWordsWithSpace(frase, nova)) por(p.added ? "entra" : p.removed ? "sai" : "igual", p.value);
        } else {
          por("sai", frase);
          por("entra", nova);
        }
      });
      i++;
    } else if (b.removed) {
      por("sai", b.value.join(""));
    } else if (b.added) {
      por("entra", b.value.join(""));
    } else {
      por("igual", b.value.join(""));
    }
  }
  return saida;
}
