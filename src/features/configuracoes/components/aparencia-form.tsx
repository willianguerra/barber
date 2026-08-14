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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import { aparenciaSchema, type AparenciaFormValues } from '../schemas';
import { salvarAparencia } from '../actions';
import { TemaPreview } from './tema-preview';

const RAIOS = [
  { valor: '0rem', rotulo: 'Reto (0)' },
  { valor: '0.25rem', rotulo: 'Levemente arredondado' },
  { valor: '0.5rem', rotulo: 'Padrão' },
  { valor: '0.75rem', rotulo: 'Arredondado' },
  { valor: '1rem', rotulo: 'Bem arredondado' },
  { valor: '1.5rem', rotulo: 'Pílula' }
];

const MODOS = [
  { valor: 'sistema', rotulo: 'Seguir o sistema' },
  { valor: 'claro', rotulo: 'Sempre claro' },
  { valor: 'escuro', rotulo: 'Sempre escuro' }
];

type CampoCor = 'primaryColor' | 'secondaryColor' | 'accentColor';

const CORES: { campo: CampoCor; rotulo: string; descricao: string }[] = [
  {
    campo: 'primaryColor',
    rotulo: 'Cor principal',
    descricao: 'Botões, links e destaques.'
  },
  {
    campo: 'secondaryColor',
    rotulo: 'Cor secundária',
    descricao: 'Botões e blocos de apoio.'
  },
  {
    campo: 'accentColor',
    rotulo: 'Cor de destaque',
    descricao: 'Selos, badges e realces.'
  }
];

export function AparenciaForm({
  valores,
  nomeEmpresa
}: {
  valores: AparenciaFormValues;
  nomeEmpresa: string;
}) {
  const [pendente, iniciarTransicao] = useTransition();

  const form = useForm<AparenciaFormValues>({
    resolver: zodResolver(aparenciaSchema),
    defaultValues: valores
  });

  // A prévia acompanha o formulário em tempo real, antes de salvar.
  const atual = form.watch();

  function onSubmit(dados: AparenciaFormValues) {
    iniciarTransicao(async () => {
      const resultado = await salvarAparencia(dados);

      if (resultado.ok) {
        toast.success(
          'Aparência salva. As cores já valem para todo o sistema.'
        );
        return;
      }

      Object.entries(resultado.campos ?? {}).forEach(([campo, mensagem]) => {
        form.setError(campo as keyof AparenciaFormValues, {
          message: mensagem
        });
      });
      toast.error(resultado.erro);
    });
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className='grid gap-6 lg:grid-cols-[1fr_minmax(280px,380px)]'
      >
        <div className='space-y-6'>
          <Card>
            <CardHeader>
              <CardTitle>Cores</CardTitle>
              <CardDescription>
                A cor do texto sobre cada cor é calculada automaticamente para
                manter o contraste legível.
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-4'>
              {CORES.map(({ campo, rotulo, descricao }) => (
                <FormField
                  key={campo}
                  control={form.control}
                  name={campo}
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{rotulo}</FormLabel>
                      <div className='flex items-center gap-3'>
                        <FormControl>
                          <input
                            type='color'
                            aria-label={rotulo}
                            className='border-input size-10 shrink-0 cursor-pointer rounded-md border bg-transparent p-1'
                            value={field.value}
                            onChange={field.onChange}
                          />
                        </FormControl>
                        <Input
                          className='max-w-36 font-mono uppercase'
                          value={field.value}
                          onChange={field.onChange}
                          aria-label={`${rotulo} em hexadecimal`}
                        />
                        <FormDescription className='mt-0'>
                          {descricao}
                        </FormDescription>
                      </div>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Estilo e modo</CardTitle>
            </CardHeader>
            <CardContent className='grid gap-4 sm:grid-cols-2'>
              <FormField
                control={form.control}
                name='borderRadius'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Raio dos componentes</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {RAIOS.map((raio) => (
                          <SelectItem key={raio.valor} value={raio.valor}>
                            {raio.rotulo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='themeMode'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Modo de cor padrão</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {MODOS.map((modo) => (
                          <SelectItem key={modo.valor} value={modo.valor}>
                            {modo.rotulo}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Vale como padrão; quem já escolheu um modo mantém a
                      preferência.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='welcomeMessage'
                render={({ field }) => (
                  <FormItem className='sm:col-span-2'>
                    <FormLabel>Mensagem de boas-vindas</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='Bem-vindo! Escolha um serviço para começar.'
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormDescription>
                      Aparece no topo da página pública de agendamento.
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
              Salvar aparência
            </Button>
          </div>
        </div>

        <div className='lg:sticky lg:top-4 lg:self-start'>
          <Card>
            <CardHeader>
              <CardTitle>Prévia</CardTitle>
              <CardDescription>
                Atualiza enquanto você mexe nos controles. Nada é aplicado ao
                sistema até salvar.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TemaPreview
                primaryColor={atual.primaryColor}
                secondaryColor={atual.secondaryColor}
                accentColor={atual.accentColor}
                borderRadius={atual.borderRadius}
                nomeEmpresa={nomeEmpresa}
                welcomeMessage={atual.welcomeMessage}
              />
            </CardContent>
          </Card>
        </div>
      </form>
    </Form>
  );
}
