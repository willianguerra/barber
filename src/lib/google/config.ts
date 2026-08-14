/**
 * Configuração do Google Calendar.
 *
 * Deliberadamente **separada** do login com Google: entrar no sistema com uma
 * conta Google não autoriza o calendário. São dois consentimentos distintos,
 * com escopos distintos, e o cliente que só quer marcar um corte nunca deveria
 * ver um pedido de acesso à agenda dele.
 */

/** Escopos mínimos para criar/atualizar eventos e consultar free/busy. */
export const ESCOPOS_CALENDAR = [
  'https://www.googleapis.com/auth/calendar.events',
  'https://www.googleapis.com/auth/calendar.readonly',
  'openid',
  'email'
] as const;

export type CredenciaisGoogleCalendar = {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
};

export function obterCredenciaisGoogleCalendar(): CredenciaisGoogleCalendar | null {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_CALENDAR_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    return null;
  }

  return { clientId, clientSecret, redirectUri };
}

export function googleCalendarConfigurado(): boolean {
  return obterCredenciaisGoogleCalendar() !== null;
}
