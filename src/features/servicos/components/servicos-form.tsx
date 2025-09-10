'use client';

import { FileUploader } from '@/components/file-uploader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { useState } from 'react';
import type { Accept } from 'react-dropzone/.';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { allowedColors, type TEventColor } from '@/calendar/types';
import { toast } from 'sonner';
import { redirect } from 'next/navigation';

// 🛡️ Configs
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES: Accept = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp']
};
// 🧩 Schema
const formSchema = z.object({
  nome: z.string().min(2, { message: 'Informe um nome válido.' }),
  duracao: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
    message: 'Duração deve ser um número positivo.'
  }),
  preco: z.string().refine((val) => !isNaN(Number(val)) && Number(val) >= 0, {
    message: 'Preço deve ser um número válido.'
  }),
  color: z.enum(allowedColors, {
    message: 'Selecione uma cor válida.'
  }),
  foto: z
    .any()
    .refine((file) => file?.length === 1, 'Imagem é obrigatória.')
    .refine(
      (file) => file?.[0]?.size <= MAX_FILE_SIZE,
      'Tamanho máximo da imagem é 5MB.'
    )
});

type ServicoClientData = {
  id: string;
  nome: string;
  duracao: number;
  preco: number;
  foto: string | null;
  color: TEventColor;
  criadoEm: string;
  atualizadoEm: string;
};
export default function ServicoForm({
  initialData,
  pageTitle
}: {
  initialData: ServicoClientData | null;
  pageTitle: string;
}) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: initialData?.nome || '',
      duracao: String(initialData?.duracao || ''),
      preco: String(initialData?.preco || ''),
      color: initialData?.color,
      foto: null // sempre começa nulo, você vai usar `preview` para mostrar a imagem se houver
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true);

      const formData = new FormData();
      formData.append('nome', values.nome);
      formData.append('duracao', values.duracao);
      formData.append('preco', values.preco);
      formData.append('color', values.color);

      // Se usuário escolheu nova imagem
      if (values.foto?.[0]) {
        formData.append('foto', values.foto[0]);
      } else if (initialData?.foto) {
        // Caso esteja editando e não tenha alterado a imagem
        formData.append('fotoUrl', initialData.foto); // sua API decide o que fazer com isso
      }

      const response = await fetch('/api/servicos', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (response.ok) {
        toast('Serviço cadastrado com sucesso!');
      } else {
        toast(result.erro || 'Erro ao cadastrar serviço');
      }
    } finally {
      form.reset();
      redirect('/admin/dashboard/servicos');
      setIsSubmitting(false);
    }
  }

  return (
    <Card className='mx-auto w-full max-w-3xl'>
      <CardHeader>
        <CardTitle className='text-left text-2xl font-bold'>
          Cadastro de Serviço
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className='space-y-8'>
            {/* Upload de Imagem */}
            <FormField
              control={form.control}
              name='foto'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Imagem</FormLabel>
                  <FormControl>
                    <div className='flex flex-col gap-4'>
                      <FileUploader
                        value={field.value}
                        onValueChange={field.onChange}
                        maxFiles={1}
                        maxSize={MAX_FILE_SIZE}
                        accept={ACCEPTED_IMAGE_TYPES}
                      />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Nome, Duração, Preço */}
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <FormField
                control={form.control}
                name='nome'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Serviço</FormLabel>
                    <FormControl>
                      <Input
                        placeholder='Informe o nome do serviço'
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='duracao'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Duração (min)</FormLabel>
                    <FormControl>
                      <Input type='number' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name='preco'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Preço</FormLabel>
                    <FormControl>
                      <Input type='number' step='0.01' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Cor */}
              <FormField
                control={form.control}
                name='color'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cor do Serviço</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder='Selecione uma cor' />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {allowedColors.map((color) => (
                          <SelectItem key={color} value={color}>
                            <div className='flex items-center gap-2'>
                              <span
                                className={`h-4 w-4 rounded-full bg-${color}-600`}
                              />
                              {color.charAt(0).toUpperCase() + color.slice(1)}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar Serviço'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
