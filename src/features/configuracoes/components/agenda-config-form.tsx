'use client';

import { useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import {
  agendamentoConfigSchema,
  type AgendamentoConfigFormValues
} from '../schemas';
import { salvarConfiguracaoAgendamento } from '../actions';

const INTERVALOS_SLOT = [5, 10, 15, 20, 30, 45, 60];

type CampoBooleano =
  | 'permitirCancelamento'
  | 'permitirReagendamento'
  | 'confirmacaoAutomatica'
  | 'permitirEscolherProfissional'
  | 'permitirQualquerProfissional'
  | 'permitirAgendamentoSemLogin'
  | 'exibirPreco'
  | 'exibirDuracao'
  | 'exibirAvaliacoesPublicas';

const OPCOES_FLUXO: {
  campo: CampoBooleano;
  titulo: string;
  descricao: string;
}[] = [
  {
    campo: 'permitirEscolherProfissional',
    titulo: 'Permitir escolher o profissional',
    descricao: 'O cliente vê a lista e escolhe com quem quer ser atendido.'
  },
  {
    campo: 'permitirQualquerProfissional',
    titulo: 'Oferecer "qualquer profissional disponível"',
    descricao:
      'Mostra todos os horários livres da barbearia e escolhe quem atende.'
  },
  {
    campo: 'permitirAgendamentoSemLogin',
    titulo: 'Permitir agendamento sem login',
    descricao:
      'O cliente informa nome e WhatsApp e agenda sem criar conta. Se já houver cadastro com aquele telefone, ele é reaproveitado.'
  },
  {
    campo: 'confirmacaoAutomatica',
    titulo: 'Confirmar agendamentos automaticamente',
    descricao:
      'Sem isso, o agendamento nasce como pendente e alguém precisa confirmar no painel.'
  },
  {
    campo: 'exibirPreco',
    titulo: 'Exibir preço dos serviços',
    descricao: 'Mostra o valor na página pública.'
  },
  {
    campo: 'exibirDuracao',
    titulo: 'Exibir duração dos serviços',
    descricao: 'Mostra quanto tempo cada serviço leva.'
  },
  {
    campo: 'exibirAvaliacoesPublicas',
    titulo: 'Exibir avaliações na página pública',
    descricao: 'Mostra nota e comentários dos clientes no perfil.'
  }
];

export function AgendaConfigForm({
  valores
}: {
  valores: AgendamentoConfigFormValues;
}) {
  const [pendente, iniciarTransicao] = useTransition();

  const form = useForm<AgendamentoConfigFormValues>({
    resolver: zodResolver(agendamentoConfigSchema),
    defaultValues: valores
  });

  const permitirCancelamento = form.watch('permitirCancelamento');
  const permitirReagendamento = form.watch('permitirReagendamento');

  function onSubmit(dados: AgendamentoConfigFormValues) {
    iniciarTransicao(async () => {
      const resultado = await salvarConfiguracaoAgendamento(dados);

      if (resultado.ok) {
        toast.success('Regras de agendamento salvas.');
        return;
      }

      Object.entries(resultado.campos ?? {}).forEach(([campo, mensagem]) => {
        form.setError(campo as keyof AgendamentoConfigFormValues, {
          message: mensagem
        });
      });
      toast.error(resultado.erro);
    });
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-6'>
        <Card>
          <CardHeader>
            <CardTitle>Janela de agendamento</CardTitle>
            <CardDescription>
              Controla quais horários aparecem para o cliente.
            </CardDescription>
          </CardHeader>
          <CardContent className='grid gap-4 sm:grid-cols-3'>
            <FormField
              control={form.control}
              name='intervaloSlotsMinutos'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Intervalo entre horários</FormLabel>
                  <Select
                    onValueChange={(valor) => field.onChange(Number(valor))}
                    value={String(field.value)}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {INTERVALOS_SLOT.map((minutos) => (
                        <SelectItem key={minutos} value={String(minutos)}>
                          {minutos} minutos
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    De quanto em quanto tempo os horários são oferecidos.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='antecedenciaMinimaMin'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Antecedência mínima (minutos)</FormLabel>
                  <FormControl>
                    <Input type='number' min={0} {...field} />
                  </FormControl>
                  <FormDescription>
                    Tempo mínimo entre agora e o horário agendado.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name='janelaMaximaDias'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Agendar com até (dias)</FormLabel>
                  <FormControl>
                    <Input type='number' min={1} {...field} />
                  </FormControl>
                  <FormDescription>
                    Quantos dias no futuro a agenda fica aberta.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Cancelamento e reagendamento</CardTitle>
          </CardHeader>
          <CardContent className='space-y-4'>
            <FormField
              control={form.control}
              name='permitirCancelamento'
              render={({ field }) => (
                <FormItem className='flex items-center justify-between gap-4'>
                  <div className='space-y-0.5'>
                    <FormLabel>Permitir que o cliente cancele</FormLabel>
                    <FormDescription>
                      Pelo link seguro enviado na confirmação.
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

            {permitirCancelamento && (
              <FormField
                control={form.control}
                name='antecedenciaCancelaMin'
                render={({ field }) => (
                  <FormItem className='max-w-xs'>
                    <FormLabel>
                      Antecedência mínima para cancelar (minutos)
                    </FormLabel>
                    <FormControl>
                      <Input type='number' min={0} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}

            <FormField
              control={form.control}
              name='permitirReagendamento'
              render={({ field }) => (
                <FormItem className='flex items-center justify-between gap-4'>
                  <div className='space-y-0.5'>
                    <FormLabel>Permitir que o cliente reagende</FormLabel>
                    <FormDescription>
                      Troca de data e hora mantendo o mesmo serviço.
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

            {permitirReagendamento && (
              <FormField
                control={form.control}
                name='antecedenciaReagendaMin'
                render={({ field }) => (
                  <FormItem className='max-w-xs'>
                    <FormLabel>
                      Antecedência mínima para reagendar (minutos)
                    </FormLabel>
                    <FormControl>
                      <Input type='number' min={0} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Fluxo público</CardTitle>
            <CardDescription>
              Como o cliente agenda pelo site da barbearia.
            </CardDescription>
          </CardHeader>
          <CardContent className='space-y-4'>
            {OPCOES_FLUXO.map((opcao) => (
              <FormField
                key={opcao.campo}
                control={form.control}
                name={opcao.campo}
                render={({ field }) => (
                  <FormItem className='flex items-center justify-between gap-4'>
                    <div className='space-y-0.5'>
                      <FormLabel>{opcao.titulo}</FormLabel>
                      <FormDescription>{opcao.descricao}</FormDescription>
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
            ))}

            {/* A regra "pelo menos um dos dois" vive no schema; o erro cai aqui. */}
            <FormMessage>
              {form.formState.errors.permitirEscolherProfissional?.message}
            </FormMessage>

            <FormField
              control={form.control}
              name='mensagemPosConfirmacao'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mensagem após a confirmação</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={3}
                      placeholder='Chegue com 10 minutos de antecedência. Se precisar remarcar, use o link deste agendamento.'
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormDescription>
                    Aparece na tela de sucesso e nas notificações.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </CardContent>
        </Card>

        <div className='flex justify-end'>
          <Button type='submit' disabled={pendente}>
            {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
            Salvar regras
          </Button>
        </div>
      </form>
    </Form>
  );
}
