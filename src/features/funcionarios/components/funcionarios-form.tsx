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
import type { Accept } from 'react-dropzone';
import { toast } from 'sonner';
import { redirect } from 'next/navigation';

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_IMAGE_TYPES: Accept = {
  'image/*': ['.jpg', '.jpeg', '.png', '.webp']
};

const formSchema = z.object({
  nome: z.string().min(2, { message: 'Informe um nome válido.' }),
  email: z.string().email({ message: 'Informe um email válido.' }),
  telefone: z.string().min(2, { message: 'Informe um telefone válido.' }),
  foto: z
    .any()
    .refine((file) => file?.length === 1, 'Imagem é obrigatória.')
    .refine(
      (file) => file?.[0]?.size <= MAX_FILE_SIZE,
      'Tamanho máximo da imagem é 5MB.'
    )
});

type FuncionarioClientData = {
  id: string;
  nome: string;
  email: string;
  telefone: string;
  foto: string | null;
};

export default function FuncionarioForm({
  initialData,
  pageTitle
}: {
  initialData: FuncionarioClientData | null;
  pageTitle: string;
}) {
  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nome: initialData?.nome || '',
      email: initialData?.email || '',
      telefone: initialData?.telefone || '',
      foto: null
    }
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(values: z.infer<typeof formSchema>) {
    try {
      setIsSubmitting(true);

      const formData = new FormData();
      formData.append('nome', values.nome);
      formData.append('email', values.email);
      formData.append('telefone', values.telefone);

      if (values.foto?.[0]) {
        formData.append('foto', values.foto[0]);
      } else if (initialData?.foto) {
        formData.append('fotoUrl', initialData.foto);
      }

      const response = await fetch('/api/funcionarios', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (response.ok) {
        toast('Funcionário cadastrado com sucesso!');
      } else {
        toast(result.erro || 'Erro ao cadastrar serviço');
      }
    } finally {
      form.reset();
      redirect('/admin/dashboard/funcionarios');
      setIsSubmitting(false);
    }
  }

  return (
    <Card className='mx-auto w-full max-w-3xl'>
      <CardHeader>
        <CardTitle className='text-left text-2xl font-bold'>
          {pageTitle}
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

            {/* Dados básicos */}
            <div className='grid grid-cols-1 gap-6 md:grid-cols-2'>
              <FormField
                control={form.control}
                name='nome'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nome do Funcionário</FormLabel>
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
                name='email'
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Email</FormLabel>
                    <FormControl>
                      <Input placeholder='email@dominio.com' {...field} />
                    </FormControl>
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
                      <Input placeholder='(XX) XXXXX-XXXX' {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <Button type='submit' disabled={isSubmitting}>
              {isSubmitting ? 'Salvando...' : 'Salvar Funcionário'}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
