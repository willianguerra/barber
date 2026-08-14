'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Check, Loader2, Pencil, Tags, Trash2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertModal } from '@/components/modal/alert-modal';
import type { CategoriaLinha } from '@/features/servicos/queries';
import {
  atualizarCategoria,
  removerCategoria
} from '@/features/servicos/actions';

/**
 * Gestão das categorias existentes: renomear e excluir.
 *
 * A criação continua no diálogo próprio — este aqui só edita o que já existe.
 * A contagem de serviços aparece na linha porque é ela que explica quando o
 * botão de excluir não vai funcionar.
 */
export function CategoriasDialog({
  categorias
}: {
  categorias: CategoriaLinha[];
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [paraRemover, setParaRemover] = useState<CategoriaLinha | null>(null);
  const [pendente, iniciarTransicao] = useTransition();

  const iniciarEdicao = (categoria: CategoriaLinha) => {
    setEditandoId(categoria.id);
    setNome(categoria.nome);
    setDescricao(categoria.descricao ?? '');
  };

  const cancelarEdicao = () => {
    setEditandoId(null);
    setNome('');
    setDescricao('');
  };

  const salvar = (id: string) => {
    iniciarTransicao(async () => {
      const resultado = await atualizarCategoria({
        id,
        dados: { nome, descricao }
      });

      if (!resultado.ok) {
        toast.error(resultado.erro);
        return;
      }

      toast.success('Categoria atualizada.');
      cancelarEdicao();
      router.refresh();
    });
  };

  const remover = () => {
    if (!paraRemover) {
      return;
    }

    iniciarTransicao(async () => {
      const resultado = await removerCategoria({ id: paraRemover.id });

      if (!resultado.ok) {
        toast.error(resultado.erro);
        setParaRemover(null);
        return;
      }

      toast.success('Categoria excluída.');
      setParaRemover(null);
      router.refresh();
    });
  };

  return (
    <>
      <Dialog open={aberto} onOpenChange={setAberto}>
        <DialogTrigger asChild>
          <Button variant='outline'>
            <Tags className='mr-2 size-4' />
            Categorias
          </Button>
        </DialogTrigger>

        <DialogContent className='sm:max-w-lg'>
          <DialogHeader>
            <DialogTitle>Categorias</DialogTitle>
            <DialogDescription>
              Renomeie ou exclua categorias. Só é possível excluir uma categoria
              sem serviços dentro.
            </DialogDescription>
          </DialogHeader>

          {categorias.length === 0 ? (
            <p className='text-muted-foreground py-6 text-center text-sm'>
              Nenhuma categoria cadastrada.
            </p>
          ) : (
            <ul className='divide-border max-h-80 divide-y overflow-y-auto'>
              {categorias.map((categoria) => (
                <li key={categoria.id} className='py-3'>
                  {editandoId === categoria.id ? (
                    <div className='space-y-2'>
                      <Input
                        value={nome}
                        onChange={(evento) => setNome(evento.target.value)}
                        placeholder='Nome'
                        aria-label='Nome da categoria'
                      />
                      <Input
                        value={descricao}
                        onChange={(evento) => setDescricao(evento.target.value)}
                        placeholder='Descrição (opcional)'
                        aria-label='Descrição da categoria'
                      />
                      <div className='flex justify-end gap-2'>
                        <Button
                          size='sm'
                          variant='ghost'
                          onClick={cancelarEdicao}
                          disabled={pendente}
                        >
                          <X className='mr-1 size-4' />
                          Cancelar
                        </Button>
                        <Button
                          size='sm'
                          onClick={() => salvar(categoria.id)}
                          disabled={pendente}
                        >
                          {pendente ? (
                            <Loader2 className='mr-1 size-4 animate-spin' />
                          ) : (
                            <Check className='mr-1 size-4' />
                          )}
                          Salvar
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className='flex items-center justify-between gap-3'>
                      <div className='min-w-0'>
                        <p className='truncate font-medium'>{categoria.nome}</p>
                        <p className='text-muted-foreground truncate text-xs'>
                          {categoria.servicos === 0
                            ? 'Nenhum serviço'
                            : `${categoria.servicos} serviço(s)`}
                          {categoria.descricao
                            ? ` · ${categoria.descricao}`
                            : ''}
                        </p>
                      </div>

                      <div className='flex shrink-0 gap-1'>
                        <Button
                          size='icon'
                          variant='ghost'
                          aria-label={`Editar ${categoria.nome}`}
                          onClick={() => iniciarEdicao(categoria)}
                        >
                          <Pencil className='size-4' />
                        </Button>
                        <Button
                          size='icon'
                          variant='ghost'
                          aria-label={`Excluir ${categoria.nome}`}
                          onClick={() => setParaRemover(categoria)}
                        >
                          <Trash2 className='text-destructive size-4' />
                        </Button>
                      </div>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </DialogContent>
      </Dialog>

      <AlertModal
        isOpen={paraRemover !== null}
        onClose={() => setParaRemover(null)}
        onConfirm={remover}
        loading={pendente}
        title={`Excluir "${paraRemover?.nome ?? ''}"?`}
        description='A categoria será removida. Os serviços não são afetados — a exclusão só é permitida quando a categoria está vazia.'
      />
    </>
  );
}
