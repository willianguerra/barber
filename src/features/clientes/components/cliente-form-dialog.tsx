'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

import { clienteSchema, type ClienteFormValues } from '../schemas';
import { atualizarCliente, criarCliente } from '../actions';

const VAZIO: ClienteFormValues = {
  nome: '',
  telefone: '',
  whatsapp: '',
  email: '',
  observacoes: ''
};

type Props = {
  /** Ausente = criação. */
  clienteId?: string;
  valoresIniciais?: ClienteFormValues;
  gatilho?: React.ReactNode;
  /** Recebe o id do cliente recém-criado — usado no agendamento rápido. */
  aoSalvar?: (clienteId: string) => void;
};

export function ClienteFormDialog({
  clienteId,
  valoresIniciais,
  gatilho,
  aoSalvar
}: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciarTransicao] = useTransition();

  const form = useForm<ClienteFormValues>({
    resolver: zodResolver(clienteSchema),
    defaultValues: valoresIniciais ?? VAZIO
  });

  const editando = Boolean(clienteId);

  function aplicarErro(erro: string, campos?: Record<string, string>) {
    Object.entries(campos ?? {}).forEach(([campo, mensagem]) => {
      form.setError(campo as keyof ClienteFormValues, { message: mensagem });
    });
    toast.error(erro);
  }

  function onSubmit(dados: ClienteFormValues) {
    iniciarTransicao(async () => {
      if (clienteId) {
        const resultado = await atualizarCliente({ id: clienteId, dados });

        if (!resultado.ok) {
          aplicarErro(resultado.erro, resultado.campos);
          return;
        }

        toast.success('Cliente atualizado.');
        setAberto(false);
        router.refresh();
        return;
      }

      const resultado = await criarCliente(dados);

      if (!resultado.ok) {
        aplicarErro(resultado.erro, resultado.campos);
        return;
      }

      toast.success('Cliente cadastrado.');
      setAberto(false);
      form.reset(VAZIO);
      aoSalvar?.(resultado.clienteId);
      router.refresh();
    });
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        {gatilho ?? (
          <Button>
            <Plus className='mr-2 size-4' />
            Novo cliente
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className='sm:max-w-lg'>
        <DialogHeader>
          <DialogTitle>
            {editando ? 'Editar cliente' : 'Novo cliente'}
          </DialogTitle>
          <DialogDescription>
            Telefone ou email são necessários para conseguir avisar o cliente
            sobre o agendamento.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <FormField
              control={form.control}
              name='nome'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nome</FormLabel>
                  <FormControl>
                    <Input placeholder='João Silva' {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className='grid gap-4 sm:grid-cols-2'>
              <FormField
                control={form.control}
                name='telefone'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Telefone</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='(11) 99999-9999'
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='whatsapp'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>WhatsApp</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='Se for diferente do telefone'
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name='email'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input
                      type='email'
                      placeholder='joao@email.com'
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='observacoes'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Observações</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder='Preferências, alergias, histórico relevante…'
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type='button'
                variant='ghost'
                onClick={() => setAberto(false)}
                disabled={pendente}
              >
                Cancelar
              </Button>
              <Button type='submit' disabled={pendente}>
                {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
                {editando ? 'Salvar' : 'Cadastrar'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
