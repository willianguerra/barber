'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { format, setHours, setMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarClock, Loader2, XCircle } from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { iniciais } from '@/lib/images';
import { formatarMoeda, ROTULOS_STATUS } from '@/features/overview/types';
import { useHorariosDisponiveis } from '@/hooks/use-horarios-disponiveis';
import {
  cancelarAgendamentoPorToken,
  reagendarAgendamentoPorToken
} from '@/features/agendamentos/acoes-token';

/**
 * Tela que o cliente vê ao abrir o link do agendamento.
 *
 * Os botões só aparecem quando a política da barbearia permite a ação — mas
 * isso é conveniência: o servidor revalida cancelamento, reagendamento e
 * antecedência a cada chamada, então esconder o botão não é a proteção.
 */

type AgendamentoResumo = {
  id: string;
  data: string;
  status: string;
  valor: number;
  duracaoMinutos: number;
  observacao: string | null;
  clienteNome: string;
  servico: { id: string; nome: string };
  funcionario: { id: string; nome: string; foto: string | null };
};

type Politicas = {
  permitirCancelamento: boolean;
  antecedenciaCancelaMin: number;
  permitirReagendamento: boolean;
  antecedenciaReagendaMin: number;
};

const STATUS_ENCERRADOS = ['CANCELADO', 'CONCLUIDO', 'NAO_COMPARECEU'];

const VARIANTE_STATUS: Record<
  string,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  CONFIRMADO: 'default',
  CONCLUIDO: 'default',
  PENDENTE: 'secondary',
  CANCELADO: 'destructive',
  NAO_COMPARECEU: 'destructive'
};

export function GerenciarAgendamento({
  agendamento,
  token,
  politicas,
  telefoneBarbearia
}: {
  agendamento: AgendamentoResumo;
  token: string;
  politicas: Politicas;
  telefoneBarbearia: string | null;
}) {
  const router = useRouter();
  const dataAgendamento = new Date(agendamento.data);

  const [cancelando, setCancelando] = useState(false);
  const [reagendando, setReagendando] = useState(false);
  const [dialogoCancelar, setDialogoCancelar] = useState(false);
  const [dialogoReagendar, setDialogoReagendar] = useState(false);
  const [novaData, setNovaData] = useState<Date | undefined>();
  const [novaHora, setNovaHora] = useState<string | undefined>();

  const encerrado = STATUS_ENCERRADOS.includes(agendamento.status);

  const {
    slots,
    carregando: carregandoSlots,
    mensagem: mensagemSlots,
    erro: erroSlots
  } = useHorariosDisponiveis({
    funcionarioId: dialogoReagendar ? agendamento.funcionario.id : undefined,
    servicoId: agendamento.servico.id,
    data: novaData,
    ignorarAgendamentoId: agendamento.id
  });

  const selecionarData = useCallback((data: Date | undefined) => {
    setNovaData(data);
    setNovaHora(undefined);
  }, []);

  const confirmarCancelamento = async () => {
    setCancelando(true);

    try {
      const resultado = await cancelarAgendamentoPorToken({
        agendamentoId: agendamento.id,
        token
      });

      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setDialogoCancelar(false);
      toast.success('Agendamento cancelado.', { position: 'top-center' });
      router.refresh();
    } finally {
      setCancelando(false);
    }
  };

  const confirmarReagendamento = async () => {
    if (!novaData || !novaHora) {
      return;
    }

    setReagendando(true);

    try {
      const [hora, minuto] = novaHora.split(':').map(Number);
      const escolhida = setMinutes(setHours(novaData, hora), minuto);

      const resultado = await reagendarAgendamentoPorToken({
        agendamentoId: agendamento.id,
        token,
        data: escolhida.toISOString()
      });

      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setDialogoReagendar(false);
      setNovaData(undefined);
      setNovaHora(undefined);
      toast.success('Agendamento remarcado.', { position: 'top-center' });
      router.refresh();
    } finally {
      setReagendando(false);
    }
  };

  return (
    <div className='w-full max-w-md space-y-4'>
      <Card>
        <CardContent className='space-y-5 p-6'>
          <div className='flex items-start justify-between gap-3'>
            <div>
              <p className='text-muted-foreground text-sm'>
                Olá, {agendamento.clienteNome.split(' ')[0]}
              </p>
              <h2 className='text-xl font-bold'>{agendamento.servico.nome}</h2>
            </div>
            <Badge variant={VARIANTE_STATUS[agendamento.status] ?? 'secondary'}>
              {ROTULOS_STATUS[agendamento.status] ?? agendamento.status}
            </Badge>
          </div>

          <div className='flex items-center gap-3'>
            <Avatar className='size-10'>
              <AvatarImage
                src={agendamento.funcionario.foto ?? undefined}
                alt={agendamento.funcionario.nome}
              />
              <AvatarFallback>
                {iniciais(agendamento.funcionario.nome)}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className='font-medium'>{agendamento.funcionario.nome}</p>
              <p className='text-muted-foreground text-sm'>
                {agendamento.duracaoMinutos} minutos
              </p>
            </div>
          </div>

          <dl className='space-y-2 text-sm'>
            <div className='flex justify-between'>
              <dt className='text-muted-foreground'>Data</dt>
              <dd className='font-medium capitalize'>
                {format(dataAgendamento, "EEEE, dd 'de' MMMM 'de' yyyy", {
                  locale: ptBR
                })}
              </dd>
            </div>
            <div className='flex justify-between'>
              <dt className='text-muted-foreground'>Horário</dt>
              <dd className='font-medium'>
                {format(dataAgendamento, 'HH:mm')}
              </dd>
            </div>
            <div className='flex justify-between'>
              <dt className='text-muted-foreground'>Valor</dt>
              <dd className='font-medium'>
                {formatarMoeda(agendamento.valor)}
              </dd>
            </div>
            {agendamento.observacao ? (
              <div className='flex justify-between gap-4'>
                <dt className='text-muted-foreground'>Observação</dt>
                <dd className='text-right'>{agendamento.observacao}</dd>
              </div>
            ) : null}
          </dl>

          {encerrado ? (
            <p className='text-muted-foreground border-t pt-4 text-sm'>
              Este agendamento está{' '}
              {(ROTULOS_STATUS[agendamento.status] ?? '').toLowerCase()} e não
              pode mais ser alterado.
              {telefoneBarbearia
                ? ` Para remarcar, fale com a barbearia: ${telefoneBarbearia}.`
                : ''}
            </p>
          ) : (
            <div className='flex flex-col gap-2 border-t pt-4 sm:flex-row'>
              {politicas.permitirReagendamento ? (
                <Button
                  variant='outline'
                  className='flex-1'
                  onClick={() => setDialogoReagendar(true)}
                >
                  <CalendarClock className='mr-2 size-4' />
                  Remarcar
                </Button>
              ) : null}

              {politicas.permitirCancelamento ? (
                <Button
                  variant='destructive'
                  className='flex-1'
                  onClick={() => setDialogoCancelar(true)}
                >
                  <XCircle className='mr-2 size-4' />
                  Cancelar
                </Button>
              ) : null}

              {!politicas.permitirReagendamento &&
              !politicas.permitirCancelamento ? (
                <p className='text-muted-foreground text-sm'>
                  Alterações pelo site estão desativadas.
                  {telefoneBarbearia
                    ? ` Fale com a barbearia: ${telefoneBarbearia}.`
                    : ''}
                </p>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogoCancelar} onOpenChange={setDialogoCancelar}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancelar agendamento</DialogTitle>
            <DialogDescription>
              Tem certeza? Esta ação não pode ser desfeita — para voltar a este
              horário será preciso agendar de novo.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className='gap-2 sm:gap-2'>
            <DialogClose asChild>
              <Button variant='secondary'>Voltar</Button>
            </DialogClose>
            <Button
              variant='destructive'
              onClick={confirmarCancelamento}
              disabled={cancelando}
            >
              {cancelando ? (
                <Loader2 className='mr-2 size-4 animate-spin' />
              ) : null}
              Cancelar agendamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={dialogoReagendar} onOpenChange={setDialogoReagendar}>
        <DialogContent className='max-h-[90vh] overflow-y-auto'>
          <DialogHeader>
            <DialogTitle>Escolher outro horário</DialogTitle>
            <DialogDescription>
              O serviço e o profissional continuam os mesmos.
            </DialogDescription>
          </DialogHeader>

          <div className='space-y-4'>
            <Calendar
              mode='single'
              selected={novaData}
              onSelect={selecionarData}
              locale={ptBR}
              fromDate={new Date()}
              className='mx-auto'
            />

            {novaData ? (
              <div className='space-y-2'>
                <p className='text-sm font-medium'>Horários disponíveis</p>

                {carregandoSlots ? (
                  <div className='flex flex-wrap gap-2'>
                    {Array.from({ length: 6 }).map((_, indice) => (
                      <Skeleton key={indice} className='h-9 w-16' />
                    ))}
                  </div>
                ) : (erroSlots ?? mensagemSlots) ? (
                  <p className='text-muted-foreground text-sm'>
                    {erroSlots ?? mensagemSlots}
                  </p>
                ) : (
                  <div className='flex flex-wrap gap-2'>
                    {slots.map((slot) => (
                      <Button
                        key={slot}
                        size='sm'
                        variant={novaHora === slot ? 'default' : 'outline'}
                        onClick={() => setNovaHora(slot)}
                      >
                        {slot}
                      </Button>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          <DialogFooter className='gap-2 sm:gap-2'>
            <DialogClose asChild>
              <Button variant='secondary'>Voltar</Button>
            </DialogClose>
            <Button
              onClick={confirmarReagendamento}
              disabled={!novaData || !novaHora || reagendando}
            >
              {reagendando ? (
                <Loader2 className='mr-2 size-4 animate-spin' />
              ) : null}
              Confirmar novo horário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
