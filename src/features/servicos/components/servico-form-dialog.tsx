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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FotoUpload } from '@/components/foto-upload';
import { allowedColors, tailwindColors } from '@/calendar/types';

import { servicoSchema, type ServicoFormValues } from '../schemas';
import { atualizarServico, criarServico } from '../actions';

const SEM_CATEGORIA = 'sem-categoria';

const VAZIO: ServicoFormValues = {
  nome: '',
  descricao: '',
  categoriaId: '',
  duracao: 30,
  intervaloApos: 0,
  preco: 0,
  color: 'blue',
  ativo: true,
  funcionarioIds: []
};

type Props = {
  /** Ausente = criação. */
  servicoId?: string;
  valoresIniciais?: ServicoFormValues;
  fotoAtual?: string | null;
  categorias: { id: string; nome: string }[];
  profissionais: { id: string; nome: string }[];
  gatilho?: React.ReactNode;
};

export function ServicoFormDialog({
  servicoId,
  valoresIniciais,
  fotoAtual,
  categorias,
  profissionais,
  gatilho
}: Props) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciarTransicao] = useTransition();

  const form = useForm<ServicoFormValues>({
    resolver: zodResolver(servicoSchema),
    defaultValues: valoresIniciais ?? VAZIO
  });

  const editando = Boolean(servicoId);

  function aplicarErro(erro: string, campos?: Record<string, string>) {
    Object.entries(campos ?? {}).forEach(([campo, mensagem]) => {
      form.setError(campo as keyof ServicoFormValues, { message: mensagem });
    });
    toast.error(erro);
  }

  function onSubmit(dados: ServicoFormValues) {
    iniciarTransicao(async () => {
      // Criar e editar são caminhos distintos: antes o formulário sempre
      // enviava POST, e salvar uma edição cadastrava um serviço duplicado.
      const resultado = servicoId
        ? await atualizarServico({ id: servicoId, dados })
        : await criarServico(dados);

      if (!resultado.ok) {
        aplicarErro(resultado.erro, resultado.campos);
        return;
      }

      toast.success(editando ? 'Serviço atualizado.' : 'Serviço cadastrado.');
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
            Novo serviço
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className='sm:max-w-2xl'>
        <DialogHeader>
          <DialogTitle>
            {editando ? 'Editar serviço' : 'Novo serviço'}
          </DialogTitle>
          <DialogDescription>
            A duração define quanto tempo o horário fica ocupado na agenda.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-4'>
            <ScrollArea className='max-h-[60vh] pr-4'>
              <div className='space-y-4'>
                {/* Só na edição: o upload precisa do id do registro. */}
                {servicoId && (
                  <FotoUpload
                    tipo='servico'
                    id={servicoId}
                    rotulo='Imagem do serviço'
                    valorAtual={fotoAtual ?? null}
                  />
                )}

                <div className='grid gap-4 sm:grid-cols-2'>
                  <FormField
                    control={form.control}
                    name='nome'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nome</FormLabel>
                        <FormControl>
                          <Input placeholder='Corte masculino' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='categoriaId'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Categoria</FormLabel>
                        <Select
                          value={field.value ? field.value : SEM_CATEGORIA}
                          onValueChange={(valor) =>
                            field.onChange(valor === SEM_CATEGORIA ? '' : valor)
                          }
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder='Sem categoria' />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value={SEM_CATEGORIA}>
                              Sem categoria
                            </SelectItem>
                            {categorias.map((categoria) => (
                              <SelectItem
                                key={categoria.id}
                                value={categoria.id}
                              >
                                {categoria.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name='descricao'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Descrição</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={2}
                          placeholder='O que está incluso neste serviço.'
                          {...field}
                          value={field.value ?? ''}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className='grid gap-4 sm:grid-cols-3'>
                  <FormField
                    control={form.control}
                    name='duracao'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Duração (min)</FormLabel>
                        <FormControl>
                          <Input type='number' min={5} step={5} {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='intervaloApos'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Intervalo depois (min)</FormLabel>
                        <FormControl>
                          <Input type='number' min={0} step={5} {...field} />
                        </FormControl>
                        <FormDescription>
                          Tempo de limpeza. Ocupa a agenda, mas não é cobrado.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name='preco'
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Preço (R$)</FormLabel>
                        <FormControl>
                          <Input type='number' min={0} step='0.01' {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name='color'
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
                              // Cor vem do mapa de hex; classes dinâmicas do
                              // tipo `bg-${cor}-600` não são geradas pelo
                              // Tailwind e ficavam invisíveis.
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
                  name='funcionarioIds'
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Profissionais habilitados</FormLabel>
                      <FormDescription>
                        Só quem estiver marcado aparece como opção para este
                        serviço no agendamento.
                      </FormDescription>
                      <FormControl>
                        <div className='grid gap-2 sm:grid-cols-2'>
                          {profissionais.length === 0 ? (
                            <p className='text-muted-foreground text-sm'>
                              Nenhum profissional ativo cadastrado.
                            </p>
                          ) : (
                            profissionais.map((profissional) => {
                              const marcado = (field.value ?? []).includes(
                                profissional.id
                              );

                              return (
                                <label
                                  key={profissional.id}
                                  className='hover:bg-muted/50 flex cursor-pointer items-center gap-2 rounded-md p-2 text-sm'
                                >
                                  <Checkbox
                                    checked={marcado}
                                    onCheckedChange={(valor) => {
                                      const atual = field.value ?? [];
                                      field.onChange(
                                        valor
                                          ? [...atual, profissional.id]
                                          : atual.filter(
                                              (id) => id !== profissional.id
                                            )
                                      );
                                    }}
                                  />
                                  {profissional.nome}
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
                        <FormLabel>Serviço ativo</FormLabel>
                        <FormDescription>
                          Inativo não aparece no agendamento público.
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
