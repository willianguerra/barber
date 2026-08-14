'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ImageIcon, Loader2, Trash2, Upload } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

type CampoBranding =
  | 'logo'
  | 'logoCompacta'
  | 'favicon'
  | 'banner'
  | 'imagemPublica';

type Props = {
  campo: CampoBranding;
  rotulo: string;
  descricao: string;
  valorAtual: string | null;
  /** Proporção da área de preview; combine com o uso real da imagem. */
  aspecto?: 'quadrado' | 'largo' | 'banner';
};

const CLASSES_ASPECTO = {
  quadrado: 'aspect-square w-24',
  largo: 'aspect-[3/1] w-48',
  banner: 'aspect-[16/6] w-full max-w-md'
} as const;

export function ImageUploadField({
  campo,
  rotulo,
  descricao,
  valorAtual,
  aspecto = 'largo'
}: Props) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState(false);
  const [previewLocal, setPreviewLocal] = useState<string | null>(null);

  const imagem = previewLocal ?? valorAtual;

  async function enviar(arquivo: File) {
    setEnviando(true);
    // Preview otimista enquanto o upload acontece.
    const urlLocal = URL.createObjectURL(arquivo);
    setPreviewLocal(urlLocal);

    try {
      const formData = new FormData();
      formData.append('campo', campo);
      formData.append('arquivo', arquivo);

      const resposta = await fetch('/api/configuracoes/branding', {
        method: 'POST',
        body: formData
      });

      const corpo = await resposta.json();

      if (!resposta.ok) {
        setPreviewLocal(null);
        toast.error(corpo.error ?? 'Não foi possível enviar a imagem.');
        return;
      }

      toast.success(`${rotulo} atualizada.`);
      router.refresh();
    } catch {
      setPreviewLocal(null);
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
      const resposta = await fetch(
        `/api/configuracoes/branding?campo=${campo}`,
        { method: 'DELETE' }
      );

      if (!resposta.ok) {
        const corpo = await resposta.json();
        toast.error(corpo.error ?? 'Não foi possível remover a imagem.');
        return;
      }

      setPreviewLocal(null);
      toast.success(`${rotulo} removida.`);
      router.refresh();
    } catch {
      toast.error('Não foi possível remover a imagem.');
    } finally {
      setRemovendo(false);
    }
  }

  const ocupado = enviando || removendo;

  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-start'>
      <div
        className={cn(
          'bg-muted/40 border-border relative shrink-0 overflow-hidden rounded-lg border',
          CLASSES_ASPECTO[aspecto]
        )}
      >
        {imagem ? (
          <Image
            src={imagem}
            alt={rotulo}
            fill
            className='object-contain p-2'
            unoptimized={imagem.startsWith('blob:')}
          />
        ) : (
          <div className='text-muted-foreground flex h-full w-full items-center justify-center'>
            <ImageIcon className='size-6' aria-hidden />
          </div>
        )}
      </div>

      <div className='flex-1 space-y-2'>
        <div>
          <p className='text-sm font-medium'>{rotulo}</p>
          <p className='text-muted-foreground text-xs'>{descricao}</p>
        </div>

        <div className='flex flex-wrap gap-2'>
          <input
            ref={inputRef}
            id={`upload-${campo}`}
            type='file'
            accept='image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon'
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
            {valorAtual ? 'Substituir' : 'Enviar'}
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
