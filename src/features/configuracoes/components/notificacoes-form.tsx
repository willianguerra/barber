'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2, Mail, MessageCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';

import { salvarPreferenciasNotificacao } from '../actions';

export type Evento =
  | 'AGENDAMENTO_CRIADO'
  | 'AGENDAMENTO_CONFIRMADO'
  | 'AGENDAMENTO_REAGENDADO'
  | 'AGENDAMENTO_CANCELADO'
  | 'AGENDAMENTO_CONCLUIDO'
  | 'LEMBRETE_24H'
  | 'LEMBRETE_2H'
  | 'PEDIDO_AVALIACAO';

export type Canal = 'EMAIL' | 'WHATSAPP';

export type Preferencia = { evento: Evento; canal: Canal; ativo: boolean };

const EVENTOS: { evento: Evento; titulo: string; descricao: string }[] = [
  {
    evento: 'AGENDAMENTO_CRIADO',
    titulo: 'Novo agendamento',
    descricao: 'Assim que o cliente marca um horário.'
  },
  {
    evento: 'AGENDAMENTO_CONFIRMADO',
    titulo: 'Confirmação',
    descricao: 'Quando o agendamento passa para confirmado.'
  },
  {
    evento: 'AGENDAMENTO_REAGENDADO',
    titulo: 'Reagendamento',
    descricao: 'Quando a data ou o horário muda.'
  },
  {
    evento: 'AGENDAMENTO_CANCELADO',
    titulo: 'Cancelamento',
    descricao: 'Quando o agendamento é cancelado.'
  },
  {
    evento: 'LEMBRETE_24H',
    titulo: 'Lembrete de 24 horas',
    descricao: 'Um dia antes do atendimento.'
  },
  {
    evento: 'LEMBRETE_2H',
    titulo: 'Lembrete de 2 horas',
    descricao: 'Pouco antes do horário marcado.'
  },
  {
    evento: 'AGENDAMENTO_CONCLUIDO',
    titulo: 'Atendimento concluído',
    descricao: 'Agradecimento após o atendimento.'
  },
  {
    evento: 'PEDIDO_AVALIACAO',
    titulo: 'Pedido de avaliação',
    descricao: 'Convite para avaliar o atendimento.'
  }
];

function chave(evento: Evento, canal: Canal) {
  return `${evento}:${canal}`;
}

export function NotificacoesForm({
  preferenciasIniciais,
  emailConfigurado,
  whatsappConfigurado
}: {
  preferenciasIniciais: Preferencia[];
  emailConfigurado: boolean;
  whatsappConfigurado: boolean;
}) {
  const [mapa, setMapa] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(
      preferenciasIniciais.map((preferencia) => [
        chave(preferencia.evento, preferencia.canal),
        preferencia.ativo
      ])
    )
  );
  const [pendente, iniciarTransicao] = useTransition();

  function alternar(evento: Evento, canal: Canal, ativo: boolean) {
    setMapa((atual) => ({ ...atual, [chave(evento, canal)]: ativo }));
  }

  function salvar() {
    const preferencias: Preferencia[] = EVENTOS.flatMap(({ evento }) =>
      (['EMAIL', 'WHATSAPP'] as Canal[]).map((canal) => ({
        evento,
        canal,
        ativo: mapa[chave(evento, canal)] ?? false
      }))
    );

    iniciarTransicao(async () => {
      const resultado = await salvarPreferenciasNotificacao({ preferencias });

      if (resultado.ok) {
        toast.success('Preferências de notificação salvas.');
        return;
      }

      toast.error(resultado.erro);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Notificações</CardTitle>
        <CardDescription>
          Escolha o que é enviado ao cliente em cada momento. Canais não
          configurados ficam desligados até que a integração seja conectada.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <div className='flex flex-wrap gap-2'>
          <Badge variant={emailConfigurado ? 'default' : 'secondary'}>
            <Mail className='mr-1.5 size-3.5' />
            Email {emailConfigurado ? 'configurado' : 'não configurado'}
          </Badge>
          <Badge variant={whatsappConfigurado ? 'default' : 'secondary'}>
            <MessageCircle className='mr-1.5 size-3.5' />
            WhatsApp {whatsappConfigurado ? 'configurado' : 'não configurado'}
          </Badge>
        </div>

        <div className='overflow-x-auto'>
          <table className='w-full min-w-lg border-collapse text-sm'>
            <thead>
              <tr className='border-border border-b'>
                <th className='py-2 text-left font-medium'>Evento</th>
                <th className='w-28 py-2 text-center font-medium'>Email</th>
                <th className='w-28 py-2 text-center font-medium'>WhatsApp</th>
              </tr>
            </thead>
            <tbody className='divide-border divide-y'>
              {EVENTOS.map(({ evento, titulo, descricao }) => (
                <tr key={evento}>
                  <td className='py-3 pr-4'>
                    <p className='font-medium'>{titulo}</p>
                    <p className='text-muted-foreground text-xs'>{descricao}</p>
                  </td>
                  <td className='py-3 text-center'>
                    <Switch
                      aria-label={`${titulo} por email`}
                      disabled={!emailConfigurado || pendente}
                      checked={mapa[chave(evento, 'EMAIL')] ?? false}
                      onCheckedChange={(valor) =>
                        alternar(evento, 'EMAIL', valor)
                      }
                    />
                  </td>
                  <td className='py-3 text-center'>
                    <Switch
                      aria-label={`${titulo} por WhatsApp`}
                      disabled={!whatsappConfigurado || pendente}
                      checked={mapa[chave(evento, 'WHATSAPP')] ?? false}
                      onCheckedChange={(valor) =>
                        alternar(evento, 'WHATSAPP', valor)
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className='flex justify-end'>
          <Button type='button' onClick={salvar} disabled={pendente}>
            {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
            Salvar preferências
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
