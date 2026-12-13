import "server-only";

/**
 * Interruptor da revisão ao vivo do e-mail (Evento 4), a única chamada de IA da
 * demonstração. O padrão é "ativa": o servidor chama o modelo quando o João pede
 * a revisão ou envia um texto próprio.
 *
 * Para desligar sem mudar o código: defina IA_MODO=inativa no servidor (na Vercel,
 * em Settings > Environment Variables, seguido de um novo deploy). Desligada, a rota
 * responde que a revisão não está disponível e a interface segue com a sugestão
 * original e com a verificação local do texto enviado. Editar e enviar nunca
 * dependem deste interruptor.
 */
const MODO_PADRAO: "ativa" | "inativa" = "ativa";

export const iaDesligada = () => (process.env.IA_MODO || MODO_PADRAO).trim().toLowerCase() !== "ativa";
