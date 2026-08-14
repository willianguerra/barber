import type { Metadata } from 'next';
import Link from 'next/link';
import {
  AlertTriangle,
  CheckCircle2,
  CircleSlash,
  XCircle
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import prisma from '@/lib/prisma';
import { emailConfigurado } from '@/lib/email/provider';
import { statusWhatsApp } from '@/lib/whatsapp/config';
import { googleCalendarConfigurado } from '@/lib/google/config';
import { mensagemDoMotivo } from '@/lib/google/oauth';
import { criptografiaDisponivel } from '@/lib/crypto';
import { iniciais } from '@/lib/images';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export const metadata: Metadata = {
  title: 'Integrações'
};

function SeloStatus({ ativo, rotulo }: { ativo: boolean; rotulo?: string }) {
  return (
    <Badge variant={ativo ? 'default' : 'secondary'}>
      {ativo ? (
        <CheckCircle2 className='mr-1.5 size-3.5' />
      ) : (
        <CircleSlash className='mr-1.5 size-3.5' />
      )}
      {rotulo ?? (ativo ? 'Configurado' : 'Não configurado')}
    </Badge>
  );
}

export default async function IntegracoesPage({
  searchParams
}: {
  searchParams: Promise<{ google?: string; motivo?: string }>;
}) {
  const { google, motivo } = await searchParams;

  const [temEmail, whatsapp, funcionarios] = await Promise.all([
    emailConfigurado(),
    statusWhatsApp(),
    prisma.funcionario.findMany({
      where: { ativo: true },
      orderBy: { nome: 'asc' },
      include: { googleCalendar: true }
    })
  ]);

  const googleDisponivel = googleCalendarConfigurado();
  const temCriptografia = criptografiaDisponivel();

  return (
    <div className='space-y-6'>
      {google === 'conectado' && (
        <div className='flex gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-4'>
          <CheckCircle2 className='mt-0.5 size-5 shrink-0 text-emerald-600' />
          <p className='text-sm'>
            Agenda conectada. Os próximos agendamentos deste profissional já
            passam a virar eventos no Google.
          </p>
        </div>
      )}

      {google === 'erro' && (
        <div className='border-destructive/40 bg-destructive/10 flex gap-3 rounded-lg border p-4'>
          <XCircle className='text-destructive mt-0.5 size-5 shrink-0' />
          {/* O texto vem de uma tabela no servidor; a query traz só o código. */}
          <p className='text-sm'>{mensagemDoMotivo(motivo)}</p>
        </div>
      )}

      {!temCriptografia && (
        <div className='border-destructive/40 bg-destructive/10 flex gap-3 rounded-lg border p-4'>
          <AlertTriangle className='text-destructive mt-0.5 size-5 shrink-0' />
          <div className='space-y-1 text-sm'>
            <p className='font-medium'>Chave de criptografia não definida</p>
            <p className='text-muted-foreground'>
              Defina <code>INTEGRATION_ENCRYPTION_KEY</code> no ambiente antes
              de conectar qualquer integração — é ela que protege os tokens
              guardados no banco. Gere com <code>openssl rand -base64 32</code>.
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className='flex-row items-start justify-between gap-4 space-y-0'>
          <div>
            <CardTitle>Google Agenda</CardTitle>
            <CardDescription>
              Cada profissional conecta a própria conta. Os agendamentos viram
              eventos na agenda dele, e compromissos particulares bloqueiam
              horários automaticamente.
            </CardDescription>
          </div>
          <SeloStatus ativo={googleDisponivel} />
        </CardHeader>
        <CardContent className='space-y-4'>
          {!googleDisponivel && (
            <p className='text-muted-foreground border-border rounded-lg border border-dashed p-4 text-sm'>
              Defina <code>GOOGLE_CALENDAR_CLIENT_ID</code>,{' '}
              <code>GOOGLE_CALENDAR_CLIENT_SECRET</code> e{' '}
              <code>GOOGLE_CALENDAR_REDIRECT_URI</code> para habilitar a
              conexão. São credenciais <strong>separadas</strong> do login com
              Google — entrar no sistema com a conta Google não autoriza o
              calendário.
            </p>
          )}

          {funcionarios.length === 0 ? (
            <p className='text-muted-foreground text-sm'>
              Cadastre profissionais para conectar agendas.
            </p>
          ) : (
            <ul className='divide-border divide-y'>
              {funcionarios.map((funcionario) => {
                const conexao = funcionario.googleCalendar;

                return (
                  <li
                    key={funcionario.id}
                    className='flex flex-wrap items-center justify-between gap-3 py-3'
                  >
                    <div className='flex items-center gap-3'>
                      <Avatar className='size-9'>
                        <AvatarImage src={funcionario.foto ?? undefined} />
                        <AvatarFallback>
                          {iniciais(funcionario.nome)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className='font-medium'>{funcionario.nome}</p>
                        <p className='text-muted-foreground text-xs'>
                          {conexao
                            ? `${conexao.googleEmail} · calendário "${conexao.calendarId}"`
                            : 'Nenhuma agenda conectada'}
                        </p>
                        {conexao?.ultimaSync && (
                          <p className='text-muted-foreground text-xs'>
                            Última sincronização:{' '}
                            {conexao.ultimaSync.toLocaleString('pt-BR')}
                          </p>
                        )}
                        {conexao?.ultimoErro && (
                          <p className='text-destructive text-xs'>
                            {conexao.ultimoErro}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className='flex items-center gap-2'>
                      <SeloStatus
                        ativo={Boolean(conexao?.ativo)}
                        rotulo={conexao?.ativo ? 'Conectado' : 'Desconectado'}
                      />
                      <Button
                        variant='outline'
                        size='sm'
                        disabled={!googleDisponivel || !temCriptografia}
                        asChild={googleDisponivel && temCriptografia}
                      >
                        {googleDisponivel && temCriptografia ? (
                          <Link
                            href={`/api/integracoes/google-calendar/conectar?funcionarioId=${funcionario.id}`}
                          >
                            {conexao ? 'Reconectar' : 'Conectar'}
                          </Link>
                        ) : (
                          <span>Conectar</span>
                        )}
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex-row items-start justify-between gap-4 space-y-0'>
          <div>
            <CardTitle>Email (Resend)</CardTitle>
            <CardDescription>
              Confirmações, lembretes e pedidos de avaliação por email.
            </CardDescription>
          </div>
          <SeloStatus ativo={temEmail} />
        </CardHeader>
        <CardContent>
          <p className='text-muted-foreground text-sm'>
            {temEmail ? (
              <>
                Enviando como <code>{process.env.EMAIL_FROM}</code>.
              </>
            ) : (
              <>
                Defina <code>RESEND_API_KEY</code> e <code>EMAIL_FROM</code> no
                ambiente. O domínio remetente precisa estar verificado no
                Resend.
              </>
            )}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className='flex-row items-start justify-between gap-4 space-y-0'>
          <div>
            <CardTitle>WhatsApp</CardTitle>
            <CardDescription>
              WhatsApp Business Platform (Cloud API oficial da Meta).
            </CardDescription>
          </div>
          <SeloStatus ativo={whatsapp.configurado} />
        </CardHeader>
        <CardContent className='space-y-2 text-sm'>
          {whatsapp.configurado ? (
            <>
              <p className='text-muted-foreground'>
                Número: {whatsapp.numeroConectado ?? '—'} · Phone Number ID:{' '}
                <code>{whatsapp.phoneNumberId}</code> · Graph API{' '}
                {whatsapp.graphApiVersion}
              </p>
              <p className='text-muted-foreground'>
                Credenciais lidas{' '}
                {whatsapp.origem === 'banco'
                  ? 'do banco (criptografadas)'
                  : 'das variáveis de ambiente'}
                . Tokens nunca são exibidos depois de salvos.
              </p>
              {whatsapp.ultimoErro && (
                <p className='text-destructive'>{whatsapp.ultimoErro}</p>
              )}
            </>
          ) : (
            <p className='text-muted-foreground'>
              Defina <code>WHATSAPP_PHONE_NUMBER_ID</code> e{' '}
              <code>WHATSAPP_ACCESS_TOKEN</code> (e{' '}
              <code>WHATSAPP_WEBHOOK_VERIFY_TOKEN</code> para receber status de
              entrega). Consulte <code>docs/INTEGRACOES.md</code>.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
