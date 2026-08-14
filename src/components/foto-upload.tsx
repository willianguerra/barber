'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type Props = {
  tipo: 'servico' | 'funcionario';
  id: string;
  rotulo: string;
  valorAtual: string | null;
  className?: string;
};

/**
 * Upload da foto de um serviço ou profissional.
 *
 * Fica separado do formulário de dados porque só faz sentido depois que o
 * registro existe — precisa do id para nomear o arquivo no CDN e para saber
 * onde gravar a URL.
 */
export function FotoUpload({ tipo, id, rotulo, valorAtual, className }: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);

  const imagem = preview ?? valorAtual;
  const ocupado = enviando || removendo;

  async function enviar(arquivo: File) {
    setEnviando(true);
    const urlLocal = URL.createObjectURL(arquivo);
    setPreview(urlLocal);

    try {
      const formData = new FormData();
      formData.append('tipo', tipo);
      formData.append('id', id);
      formData.append('arquivo', arquivo);

      const resposta = await fetch('/api/uploads', {
        method: 'POST',
        body: formData
      });

      const corpo = await resposta.json();

      if (!resposta.ok) {
        setPreview(null);
        toast.error(corpo.error ?? 'Não foi possível enviar a imagem.');
        return;
      }

      toast.success('Foto atualizada.');
      router.refresh();
    } catch {
      setPreview(null);
      toast.error('Não foi possível enviar a imagem. Verifique sua conexão.');
    } finally {
      URL.revokeObjectURL(urlLocal);
      setEnviando(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  }

  async function remover() {
    setRemovendo(true);

    try {
      const resposta = await fetch(`/api/uploads?tipo=${tipo}&id=${id}`, {
        method: 'DELETE'
      });

      if (!resposta.ok) {
        const corpo = await resposta.json();
        toast.error(corpo.error ?? 'Não foi possível remover a imagem.');
        return;
      }

      setPreview(null);
      toast.success('Foto removida.');
      router.refresh();
    } catch {
      toast.error('Não foi possível remover a imagem.');
    } finally {
      setRemovendo(false);
    }
  }

  return (
    <div className={cn('flex items-start gap-4', className)}>
      <div className='bg-muted/40 border-border relative size-20 shrink-0 overflow-hidden rounded-lg border'>
        {imagem ? (
          <Image
            src={imagem}
            alt={rotulo}
            fill
            className='object-cover'
            unoptimized={imagem.startsWith('blob:')}
          />
        ) : (
          <div className='text-muted-foreground flex h-full w-full items-center justify-center'>
            <ImageIcon className='size-6' aria-hidden />
          </div>
        )}
      </div>

      <div className='space-y-2'>
        <p className='text-sm font-medium'>{rotulo}</p>

        <div className='flex flex-wrap gap-2'>
          <input
            ref={inputRef}
            type='file'
            accept='image/png,image/jpeg,image/webp'
            className='sr-only'
            onChange={(evento) => {
              const arquivo = evento.target.files?.[0];
              if (arquivo) {
                enviar(arquivo);
              }
            }}
          />

          <Button
            type='button'
            variant='outline'
            size='sm'
            disabled={ocupado}
            onClick={() => inputRef.current?.click()}
          >
            {enviando ? (
              <Loader2 className='mr-2 size-4 animate-spin' />
            ) : (
              <Upload className='mr-2 size-4' />
            )}
            {valorAtual ? 'Substituir' : 'Enviar foto'}
          </Button>

          {valorAtual && (
            <Button
              type='button'
              variant='ghost'
              size='sm'
              disabled={ocupado}
              onClick={remover}
            >
              {removendo ? (
                <Loader2 className='mr-2 size-4 animate-spin' />
              ) : (
                <Trash2 className='mr-2 size-4' />
              )}
              Remover
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
