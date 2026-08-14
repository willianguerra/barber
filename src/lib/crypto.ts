import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
  timingSafeEqual
} from 'crypto';

/**
 * Criptografia dos segredos de integração guardados no banco (tokens do Google
 * Calendar e do WhatsApp).
 *
 * AES-256-GCM: além de cifrar, autentica — um valor adulterado no banco falha
 * na decifragem em vez de devolver lixo. O formato guardado é
 * `v1.<iv>.<authTag>.<ciphertext>`, tudo em base64url, com o prefixo de versão
 * para permitir trocar o algoritmo no futuro sem quebrar registros antigos.
 */

const ALGORITMO = 'aes-256-gcm';
const VERSAO = 'v1';
const TAMANHO_IV = 12; // recomendado para GCM

export class ChaveDeCriptografiaAusenteError extends Error {
  constructor() {
    super(
      'INTEGRATION_ENCRYPTION_KEY não definida. Gere uma com: openssl rand -base64 32'
    );
    this.name = 'ChaveDeCriptografiaAusenteError';
  }
}

function obterChave(): Buffer {
  const bruta = process.env.INTEGRATION_ENCRYPTION_KEY;

  if (!bruta) {
    throw new ChaveDeCriptografiaAusenteError();
  }

  // Aceita a chave em base64 (32 bytes) ou qualquer string, derivando 32 bytes
  // por SHA-256 — assim uma chave mal formatada não quebra o boot.
  const buffer = Buffer.from(bruta, 'base64');

  return buffer.length === 32
    ? buffer
    : createHash('sha256').update(bruta).digest();
}

export function criptografiaDisponivel(): boolean {
  return Boolean(process.env.INTEGRATION_ENCRYPTION_KEY);
}

export function criptografar(texto: string): string {
  const chave = obterChave();
  const iv = randomBytes(TAMANHO_IV);
  const cipher = createCipheriv(ALGORITMO, chave, iv);

  const cifrado = Buffer.concat([cipher.update(texto, 'utf8'), cipher.final()]);

  return [
    VERSAO,
    iv.toString('base64url'),
    cipher.getAuthTag().toString('base64url'),
    cifrado.toString('base64url')
  ].join('.');
}

export function descriptografar(valor: string): string {
  const [versao, ivB64, tagB64, cifradoB64] = valor.split('.');

  if (versao !== VERSAO || !ivB64 || !tagB64 || !cifradoB64) {
    throw new Error('Valor criptografado em formato desconhecido.');
  }

  const decipher = createDecipheriv(
    ALGORITMO,
    obterChave(),
    Buffer.from(ivB64, 'base64url')
  );

  decipher.setAuthTag(Buffer.from(tagB64, 'base64url'));

  return Buffer.concat([
    decipher.update(Buffer.from(cifradoB64, 'base64url')),
    decipher.final()
  ]).toString('utf8');
}

/**
 * Hash de tokens de uso único (link de cancelamento, reset de senha).
 *
 * SHA-256 sem salt é adequado aqui: o token tem 256 bits de entropia aleatória,
 * então não há espaço de busca para força bruta ou rainbow table. Guardar o
 * hash, e não o token, significa que vazar o banco não dá acesso aos links.
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function gerarToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url');
}

/** Comparação em tempo constante, para verificar tokens sem vazar timing. */
export function tokensIguais(a: string, b: string): boolean {
  const bufferA = Buffer.from(a);
  const bufferB = Buffer.from(b);

  if (bufferA.length !== bufferB.length) {
    return false;
  }

  return timingSafeEqual(bufferA, bufferB);
}
