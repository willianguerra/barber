import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Card,
  CardHeader,
  CardContent,
  CardTitle,
  CardDescription
} from '@/components/ui/card';
import type { Prisma } from '@prisma/client';

interface RecentSalesProps {
  agendamentos: Prisma.AgendamentoGetPayload<{
    include: {
      servico: true;
      usuario: true;
    };
  }>[];
}
export function RecentSales({ agendamentos }: RecentSalesProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Atendimentos Recentes</CardTitle>
        <CardDescription>
          Esses foram os últimos serviços realizados.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className='max-h-96 space-y-8 overflow-auto'>
          {agendamentos.map((agendamento) => (
            <div key={agendamento.id} className='flex items-center'>
              <Avatar className='h-9 w-9'>
                <AvatarImage src={agendamento.usuario.foto || undefined} />
                <AvatarFallback>
                  {agendamento.usuario.nome
                    ?.split(' ')
                    .map((n) => n[0])
                    .join('')
                    .toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className='ml-4 space-y-1'>
                <p className='text-sm leading-none font-medium'>
                  {agendamento.usuario.nome}
                </p>
                <p className='text-muted-foreground text-sm'>
                  {agendamento.servico.nome}
                </p>
              </div>
              <div className='ml-auto font-medium'>
                R${' '}
                {Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL'
                }).format(Number(agendamento.servico.preco))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
