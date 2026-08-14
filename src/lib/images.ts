/**
 * Imagens de fallback servidas localmente — evita depender de CDNs externos
 * (e de hosts precisarem estar liberados em `next.config.js`).
 */
export const AVATAR_FALLBACK = '/no-picture.png';

/** Retorna a foto informada ou o avatar padrão, tratando string vazia. */
export function fotoOuFallback(foto?: string | null): string {
  const valor = foto?.trim();
  return valor ? valor : AVATAR_FALLBACK;
}

/** Iniciais para `AvatarFallback` quando não há foto. */
export function iniciais(nome?: string | null): string {
  if (!nome) {
    return '--';
  }

  const partes = nome.trim().split(/\s+/).filter(Boolean);

  if (partes.length === 0) {
    return '--';
  }

  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }

  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}
