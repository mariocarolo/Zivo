import { LIMITES, type EntradaEvidencia } from "./ai/tipos";

export interface ArquivoPronto {
  entrada: EntradaEvidencia;
  miniatura?: string;
  previa?: string;
}

const IMAGENS = ["image/png", "image/jpeg", "image/webp"];
const MAX_IMAGEM_ORIGINAL = 12_000_000;
const MAX_TEXTO_BYTES = 200_000;
const LADO_MAXIMO = 1568;

function desenhar(bitmap: ImageBitmap, lado: number, qualidade: number): string {
  const escala = Math.min(1, lado / Math.max(bitmap.width, bitmap.height));
  const tela = document.createElement("canvas");
  tela.width = Math.max(1, Math.round(bitmap.width * escala));
  tela.height = Math.max(1, Math.round(bitmap.height * escala));
  const ctx = tela.getContext("2d");
  if (!ctx) throw new Error("canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, tela.width, tela.height);
  ctx.drawImage(bitmap, 0, 0, tela.width, tela.height);
  return tela.toDataURL("image/jpeg", qualidade);
}

/**
 * Prepara o arquivo no navegador. O tipo vem do conteúdo declarado pelo navegador
 * e da extensão; o nome do arquivo não muda a análise. Imagens são reduzidas antes
 * do envio; o servidor confere de novo o tipo e o tamanho.
 */
export async function prepararArquivo(arquivo: File): Promise<ArquivoPronto | { erro: string }> {
  const nome = arquivo.name.slice(0, 120) || "arquivo";
  const ext = nome.toLowerCase().split(".").pop() ?? "";
  const ehImagem = IMAGENS.includes(arquivo.type) || ["png", "jpg", "jpeg", "webp"].includes(ext);
  const ehTexto = arquivo.type === "text/plain" || arquivo.type === "message/rfc822" || ["txt", "eml"].includes(ext);

  if (ehImagem) {
    if (arquivo.size > MAX_IMAGEM_ORIGINAL) return { erro: "A imagem passa de 12 MB. Envie uma captura menor." };
    let bitmap: ImageBitmap;
    try {
      bitmap = await createImageBitmap(arquivo);
    } catch {
      return { erro: "Não consegui abrir a imagem. Envie um PNG, JPG ou WebP." };
    }
    try {
      const dados = desenhar(bitmap, LADO_MAXIMO, 0.88);
      const base64 = dados.slice(dados.indexOf(",") + 1);
      if (base64.length > Math.ceil((LIMITES.imagemBytes * 4) / 3)) return { erro: "A imagem ficou grande demais depois de reduzida. Recorte só a conversa." };
      return {
        entrada: { tipo: "imagem", nome, mediaType: "image/jpeg", base64 },
        miniatura: desenhar(bitmap, 240, 0.7),
      };
    } catch {
      return { erro: "Não consegui preparar a imagem neste navegador." };
    } finally {
      bitmap.close();
    }
  }

  if (ehTexto) {
    if (arquivo.size > MAX_TEXTO_BYTES) return { erro: "O arquivo de texto passa de 200 KB. Envie só a mensagem relevante." };
    const texto = (await arquivo.text()).replace(/\r\n/g, "\n");
    if (!texto.trim()) return { erro: "O arquivo de texto está vazio." };
    if (texto.includes("\u0000")) return { erro: "O arquivo não parece ser texto. Envie um TXT ou EML." };
    if (texto.length > LIMITES.textoCaracteres) {
      return { erro: `O texto passa de ${LIMITES.textoCaracteres.toLocaleString("pt-BR")} caracteres. Envie só a mensagem relevante.` };
    }
    return { entrada: { tipo: "texto", nome, texto }, previa: previaDoTexto(texto) };
  }

  return { erro: `Formato não aceito. Envie ${LIMITES.formatos}.` };
}

/**
 * Como um arquivo de texto aparece na conversa. Em um e-mail (.eml), mostra o corpo,
 * não os cabeçalhos técnicos. O modelo continua recebendo o arquivo inteiro.
 */
export function previaDoTexto(texto: string): string {
  const t = texto.replace(/\r\n/g, "\n").trim();
  const corte = t.indexOf("\n\n");
  const cabecalho = corte > 0 ? t.slice(0, corte) : "";
  const eEmail = /^(From|To|Date|Subject):/im.test(cabecalho) && cabecalho.split("\n").every((l) => /^[A-Za-z-]+:\s|^\s/.test(l));
  const corpo = eEmail ? t.slice(corte).trim() : t;
  return corpo.length > 320 ? `${corpo.slice(0, 320).trimEnd()}…` : corpo;
}
