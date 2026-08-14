import type { Metadata } from 'next';

import prisma from '@/lib/prisma';
import { emailConfigurado } from '@/lib/email/provider';
import { whatsappConfigurado } from '@/lib/whatsapp/config';
import {
  NotificacoesForm,
  type Preferencia
} from '@/features/configuracoes/components/notificacoes-form';

export const metadata: Metadata = {
  title: 'Notificações'
};

export default async function NotificacoesPage() {
  const [preferencias, temEmail, temWhatsapp] = await Promise.all([
    prisma.configuracaoNotificacao.findMany(),
    emailConfigurado(),
    whatsappConfigurado()
  ]);

  return (
    <NotificacoesForm
      preferenciasIniciais={preferencias as Preferencia[]}
      emailConfigurado={temEmail}
      whatsappConfigurado={temWhatsapp}
    />
  );
}
