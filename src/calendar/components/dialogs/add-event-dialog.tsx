'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';

import { useDisclosure } from '@/hooks/use-disclosure';
import { useCalendar } from '@/calendar/contexts/calendar-context';

import { Button } from '@/components/ui/button';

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

import {
  Select,
  SelectItem,
  SelectContent,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import {
  Form,
  FormField,
  FormLabel,
  FormItem,
  FormControl,
  FormMessage
} from '@/components/ui/form';

import { parseTimeToDate } from '@/lib/utils'; // Crie uma função auxiliar para isso
import { AgendamentoAdminItem } from '../agendamento-admin-item';

const agendamentoSchema = z.object({
  usuarioId: z.string().min(1, 'Usuário é obrigatório'),
  funcionarioId: z.string().min(1, 'Funcionário é obrigatório'),
  servicoId: z.string().min(1, 'Serviço é obrigatório'),
  startDate: z.date(),
  startTime: z.object({
    hour: z.number(),
    minute: z.number()
  })
});

type TAgendamentoForm = z.infer<typeof agendamentoSchema>;

interface IProps {
  children: React.ReactNode;
  startDate?: Date;
  startTime?: { hour: number; minute: number };
}

export function AddEventDialog({ children, startDate, startTime }: IProps) {
  const { users, funcionarios, servicos } = useCalendar();
  const { isOpen, onClose, onToggle } = useDisclosure();
  const form = useForm<TAgendamentoForm>({
    resolver: zodResolver(agendamentoSchema),
    defaultValues: {
      usuarioId: '',
      funcionarioId: '',
      servicoId: '',
      startDate,
      startTime
    }
  });
  const [watchFuncionario, watchServico, watchCliente] = form.watch([
    'funcionarioId',
    'servicoId',
    'usuarioId'
  ]);

  const onSubmit = async (values: TAgendamentoForm) => {
    const data = parseTimeToDate(values.startDate, values.startTime); // Retorna Date com hora e minuto combinados

    await fetch('/api/agendamentos', {
      method: 'POST',
      body: JSON.stringify({
        usuarioId: values.usuarioId,
        funcionarioId: values.funcionarioId,
        servicoId: values.servicoId,
        data
      }),
      headers: {
        'Content-Type': 'application/json'
      }
    });

    onClose();
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onToggle}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo Agendamento</DialogTitle>
          <DialogDescription>
            Preencha os campos abaixo para agendar um serviço.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form
            id='agendamento-form'
            onSubmit={form.handleSubmit(onSubmit)}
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

            {watchFuncionario !== '' &&
              watchServico !== '' &&
              watchCliente !== '' && (
                <AgendamentoAdminItem
                  agendamentoId=''
                  clienteId={form.getValues('usuarioId')}
                  funcionario={
                    funcionarios.filter(
                      (funcionario) => funcionario.id === watchFuncionario
                    )[0]
                  }
                  servico={
                    servicos.filter((servico) => servico.id === watchServico)[0]
                  }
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
