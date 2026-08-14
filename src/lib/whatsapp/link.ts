/**
 * Monta um link `wa.me` para abrir a conversa com o cliente.
 *
 * Isto é só um atalho de contato manual — nada a ver com a Cloud API, que envia
 * as mensagens automáticas.
 */
export function linkWhatsApp(telefone: string, mensagem?: string): string {
  const digitos = telefone.replace(/\D/g, '');

  // Sem DDI, assume Brasil: `wa.me` exige o número completo.
  const numero = digitos.length <= 11 ? `55${digitos}` : digitos;

  const base = `https://wa.me/${numero}`;

  return mensagem ? `${base}?text=${encodeURIComponent(mensagem)}` : base;
}
