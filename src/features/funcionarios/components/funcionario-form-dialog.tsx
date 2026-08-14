'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { allowedColors, tailwindColors } from '@/calendar/types';

import { funcionarioSchema, type FuncionarioFormValues } from '../schemas';
import { atualizarFuncionario, criarFuncionario } from '../actions';

const VAZIO: FuncionarioFormValues = {
  nome: '',
  email: '',
  telefone: '',
  cargo: '',
  bio: '',
  cor: 'blue',
  comissao: '',
  ativo: true,
  servicoIds: []
};

type Props = {
  funcionarioId?: string;
  valoresIniciais?: FuncionarioFormValues;
  servicos: { id: string; nome: string }[];
  gatilho?: React.ReactNode;
};

export function FuncionarioFormDialog({
  funcionarioId,
  valoresIniciais,
  servicos,
  gatilho
}: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciarTransicao] = useTransition();

  const form = useForm<FuncionarioFormValues>({
    resolver: zodResolver(funcionarioSchema),
    defaultValues: valoresIniciais ?? VAZIO
  });

  const editando = Boolean(funcionarioId);

  function onSubmit(dados: FuncionarioFormValues) {
    iniciarTransicao(async () => {
      const resultado = funcionarioId
        ? await atualizarFuncionario({ id: funcionarioId, dados })
        : await criarFuncionario(dados);

      if (!resultado.ok) {
        Object.entries(resultado.campos ?? {}).forEach(([campo, mensagem]) => {
          form.setError(campo as keyof FuncionarioFormValues, {
            message: mensagem
          });
        });
        toast.error(resultado.erro);
        return;
      }

      toast.success(
        editando ? 'Profissional atualizado.' : 'Profissional cadastrado.'
      );
      setAberto(false);

      if (!editando) {
        form.reset(VAZIO);
      }

      router.refresh();
    });
  }

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        {gatilho ?? (
          <Button>
            <Plus className='mr-2 size-4' />
            Novo profissional
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editando ? 'Editar profissional' : 'Novo profissional'}
          </DialogTitle>
          <DialogDescription>
            Depois de cadastrar, defina a jornada na página do profissional —
            sem ela, ele herda o horário do estabelecimento.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <ScrollArea className='max-h-[60vh] pr-4'>
              <div className='space-y-4'>
                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='nome'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome</FormLabel>
                        <FormControl>
                          <Input placeholder='Carlos Souza' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='cargo'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cargo</FormLabel>
                        <FormControl>
                          <Input
                            placeholder='Barbeiro sênior'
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
                    name='email'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input
                            type='email'
                            placeholder='carlos@barbearia.com.br'
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Usado para conectar a agenda do Google.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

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
                </div>

                <FormField
                  control={form.control}
                  name='bio'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder='Especialidades e experiência. Aparece na página pública.'
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='cor'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Cor na agenda</FormLabel>
                        <FormControl>
                          <div className='flex flex-wrap gap-2'>
                            {allowedColors.map((cor) => (
                              <button
                                key={cor}
                                type='button'
                                aria-label={cor}
                                aria-pressed={field.value === cor}
                                onClick={() => field.onChange(cor)}
                                className={
                                  field.value === cor
                                    ? 'ring-ring ring-offset-background size-8 rounded-full ring-2 ring-offset-2'
                                    : 'size-8 rounded-full'
                                }
                                style={{ backgroundColor: tailwindColors[cor] }}
                              />
                            ))}
                          </div>
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='comissao'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Comissão (%)</FormLabel>
                        <FormControl>
                          <Input
                            type='number'
                            min={0}
                            max={100}
                            step='0.01'
                            placeholder='Opcional'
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
                  name='servicoIds'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Serviços que executa</FormLabel>
                      <FormControl>
                        <div className='grid gap-2 sm:grid-cols-2'>
                          {servicos.length === 0 ? (
                            <p className='text-muted-foreground text-sm'>
                              Nenhum serviço ativo cadastrado.
                            </p>
                          ) : (
                            servicos.map((servico) => {
                              const marcado = (field.value ?? []).includes(
                                servico.id
                              );

                              return (
                                <label
                                  key={servico.id}
                                  className='hover:bg-muted/50 flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm'
                                >
                                  <Checkbox
                                    checked={marcado}
                                    onCheckedChange={(valor) => {
                                      const atual = field.value ?? [];
                                      field.onChange(
                                        valor
                                          ? [...atual, servico.id]
                                          : atual.filter(
                                              (id) => id !== servico.id
                                            )
                                      );
                                    }}
                                  />
                                  {servico.nome}
                                </label>
                              );
                            })
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name='ativo'
                  render={({ field }) => (
                    <FormItem className='flex items-center justify-between gap-4'>
                      <div className='space-y-0.5'>
                        <FormLabel>Profissional ativo</FormLabel>
                        <FormDescription>
                          Inativo não recebe novos agendamentos.
                        </FormDescription>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </ScrollArea>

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
