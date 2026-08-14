'use client';

import { parseISO } from 'date-fns';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';

import { useDisclosure } from '@/hooks/use-disclosure';
import { useCalendar } from '@/calendar/contexts/calendar-context';

import { Button } from '@/components/ui/button';
import {
  Form,
  FormField,
  FormLabel,
  FormItem,
  FormControl,
  FormMessage
} from '@/components/ui/form';
import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import {
  Dialog,
  DialogHeader,
  DialogClose,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';

import { eventSchema } from '@/calendar/schemas';

import type { IEvent } from '@/calendar/interfaces';
import type { TEventFormData } from '@/calendar/schemas';
import { AgendamentoAdminItem2 } from '../agendamento-admin-item2';

interface IProps {
  children: React.ReactNode;
  event: IEvent;
}

export function EditEventDialog({ children, event }: IProps) {
  const { isOpen, onToggle } = useDisclosure();
  const { users, funcionarios, servicos } = useCalendar();

  const form = useForm<TEventFormData>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      usuarioId: event.usuario.id,
      funcionarioId: event.funcionario.id,
      servicoId: event.servico.id,
      startDate: parseISO(event.startDate),
      startTime: {
        hour: parseISO(event.startDate).getHours(),
        minute: parseISO(event.startDate).getMinutes()
      }
    }
  });

  const [watchFuncionario, watchServico, watchCliente] = form.watch([
    'funcionarioId',
    'servicoId',
    'usuarioId'
  ]);

  // A gravação acontece em `AgendamentoAdminItem2`, junto da escolha do novo
  // horário — é ele que conhece a grade de disponibilidade. Este formulário só
  // seleciona cliente, profissional e serviço.
  const funcionarioSelecionado = funcionarios.find(
    (funcionario) => funcionario.id === watchFuncionario
  );
  const servicoSelecionado = servicos.find(
    (servico) => servico.id === watchServico
  );

  const podeEscolherHorario = Boolean(
    watchCliente && funcionarioSelecionado && servicoSelecionado
  );

  return (
    <Dialog open={isOpen} onOpenChange={onToggle}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Editar agendamento</DialogTitle>
          <DialogDescription>
            Ajuste cliente, profissional ou serviço e escolha o novo horário. A
            disponibilidade é recalculada a cada mudança.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id='agendamento-form'
            onSubmit={(evento) => evento.preventDefault()}
            className='grid gap-4 py-4'
          >
            <FormField
              control={form.control}
              name='usuarioId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cliente</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder='Selecione o cliente' />
                      </SelectTrigger>
                      <SelectContent>
                        {users.map((u) => (
                          <SelectItem key={u.id} value={u.id}>
                            {u.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='funcionarioId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Funcionário</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder='Selecione o funcionário' />
                      </SelectTrigger>
                      <SelectContent>
                        {funcionarios.map((f) => (
                          <SelectItem key={f.id} value={f.id}>
                            {f.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='servicoId'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Serviço</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger>
                        <SelectValue placeholder='Selecione o serviço' />
                      </SelectTrigger>
                      <SelectContent>
                        {servicos.map((s) => (
                          <SelectItem key={s.id} value={s.id}>
                            {s.nome}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Os valores vêm do que está selecionado agora, não do evento
                original: sem isso, trocar de profissional na lista acima não
                mudava nada ao salvar. */}
            {podeEscolherHorario && (
              <AgendamentoAdminItem2
                agendamentoId={event.id}
                clienteId={watchCliente}
                funcionario={funcionarioSelecionado!}
                servico={servicoSelecionado!}
              />
            )}
          </form>
        </Form>

        <DialogFooter>
          <DialogClose asChild>
            <Button type='button' variant='outline'>
              Fechar
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
