import { useForm, type SubmitHandler } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { DialogContent, DialogHeader, DialogTitle } from './ui/dialog';

import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';

const ACCEPTED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
];

interface RegisterDialogProps {
  setOpenRegisterDialog: (isOpen: boolean) => void;
}
export function RegisterDialog({ setOpenRegisterDialog }: RegisterDialogProps) {
  const cadastroSchema = z.object({
    email: z.string().email('Email inválido').min(1, 'Email obrigatório'),
    senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres'),
    nome: z.string().min(1, 'Nome obrigatório'),
    telefone: z.string().min(15, 'Telefone inválido'),
    foto: z
      .any()
      .refine((files) => files?.length > 0, {
        message: 'A imagem é obrigatória'
      })
      .refine((files) => files[0]?.size <= 700000, {
        message: 'Tamanho máximo: 70KB'
      })
      .refine((files) => ACCEPTED_IMAGE_TYPES.includes(files[0]?.type), {
        message: 'Apenas .jpg, .jpeg, .png e .webp são aceitos'
      })
  });

  type CadastroFormInputs = z.infer<typeof cadastroSchema>;

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<CadastroFormInputs>({
    resolver: zodResolver(cadastroSchema)
  });

  const onSubmit: SubmitHandler<CadastroFormInputs> = async (data) => {
    try {
      const formData = new FormData();
      formData.append('nome', data.nome);
      formData.append('email', data.email);
      formData.append('senha', data.senha);
      formData.append('telefone', data.telefone || ''); // Caso o telefone seja opcional

      // Verificar se a foto está presente
      if (data.foto && data.foto[0]) {
        formData.append('foto', data.foto[0]); // Envia o primeiro arquivo se for um array
      } else if (data.foto) {
        formData.append('foto', data.foto); // Envia o arquivo se for um único arquivo
      }

      // Envia os dados de cadastro para a API
      const response = await fetch('/api/auth/cadastro', {
        method: 'POST',
        body: formData
      });

      const result = await response.json();

      if (response.ok) {
        toast('Usuário cadastrado com sucesso!');
        reset();
        setOpenRegisterDialog(false);
        // Você pode redirecionar para a página de login ou para onde for necessário
      } else {
        toast(result.erro || 'Erro ao cadastrar usuário');
      }
    } catch (error) {
      toast('Erro ao realizar cadastro');
    }
  };

  return (
    <DialogContent className='flex flex-col items-center justify-center rounded-lg border-none'>
      <DialogHeader>
        <DialogTitle className='text-center'>
          Cadastre-se na plataforma
        </DialogTitle>
      </DialogHeader>

      <div className='flex w-full flex-col gap-4'>
        <div>
          <form onSubmit={handleSubmit(onSubmit)} className='space-y-1'>
            <div className='grid grid-cols-2 gap-2'>
              <div>
                <Label htmlFor='email'>Nome</Label>
                <Input
                  id='nome'
                  type='text'
                  {...register('nome')}
                  className={`w-full ${errors.email ? 'border-red-500' : ''}`}
                />
                {errors.nome && (
                  <p className='text-sm text-red-500'>{errors.nome.message}</p>
                )}
              </div>

              <div>
                <Label htmlFor='telefone'>Telefone</Label>
                <Input
                  id='telefone'
                  type='text'
                  {...register('telefone')}
                  className={`w-full ${errors.telefone ? 'border-red-500' : ''}`}
                />
                {errors.telefone && (
                  <p className='text-sm text-red-500'>
                    {errors.telefone.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <Label htmlFor='foto'>Foto</Label>
              <Input
                id='foto'
                type='file'
                {...register('foto')}
                className={`w-full ${errors.foto ? 'border-red-500' : ''}`}
              />
              <p className='text-sm text-red-500'>
                {errors.foto && typeof errors.foto.message === 'string' && (
                  <span>{errors.foto.message}</span>
                )}
              </p>
            </div>

            <div>
              <Label htmlFor='email'>Email</Label>
              <Input
                id='email'
                type='email'
                {...register('email')}
                className={`w-full ${errors.email ? 'border-red-500' : ''}`}
              />
              {errors.email && (
                <p className='text-sm text-red-500'>{errors.email.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor='senha'>Senha</Label>
              <Input
                id='senha'
                type='password'
                {...register('senha')}
                className={`mb-0 w-full ${errors.senha ? 'border-red-500' : ''}`}
              />
              {errors.senha && (
                <p className='text-sm text-red-500'>{errors.senha.message}</p>
              )}

              <Button type='submit' className='w-full'>
                Cadastrar
              </Button>
            </div>
          </form>
        </div>
      </div>
    </DialogContent>
  );
}
