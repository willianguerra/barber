'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent
} from '@dnd-kit/core';
import {
  restrictToParentElement,
  restrictToVerticalAxis
} from '@dnd-kit/modifiers';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowUpDown, GripVertical, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/**
 * Reordenação por arrastar-e-soltar.
 *
 * O campo `ordem` já existia e era respeitado na exibição, mas não havia como
 * alterá-lo. A ordem só é gravada ao confirmar: arrastar sem salvar não muda
 * nada, e uma lista meio reordenada nunca chega ao banco.
 *
 * Os sensores incluem teclado (`sortableKeyboardCoordinates`), então a
 * reordenação também funciona sem mouse.
 */

export type ItemOrdenavel = {
  id: string;
  nome: string;
  detalhe?: string | null;
  inativo?: boolean;
};

function Linha({ item }: { item: ItemOrdenavel }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: item.id });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'bg-background flex items-center gap-3 rounded-lg border p-3',
        isDragging && 'ring-primary relative z-10 shadow-lg ring-2'
      )}
    >
      <button
        type='button'
        className='text-muted-foreground hover:text-foreground focus-visible:ring-ring cursor-grab touch-none rounded focus-visible:ring-2 focus-visible:outline-none active:cursor-grabbing'
        aria-label={`Mover ${item.nome}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className='size-5' />
      </button>

      <div className='min-w-0'>
        <p className={cn('truncate font-medium', item.inativo && 'opacity-60')}>
          {item.nome}
          {item.inativo ? ' (inativo)' : ''}
        </p>
        {item.detalhe ? (
          <p className='text-muted-foreground truncate text-xs'>
            {item.detalhe}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function ReordenarDialog({
  itens,
  titulo,
  descricao,
  rotuloBotao = 'Reordenar',
  aoSalvar
}: {
  itens: ItemOrdenavel[];
  titulo: string;
  descricao: string;
  rotuloBotao?: string;
  aoSalvar: (ids: string[]) => Promise<{ ok: boolean; erro?: string }>;
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [lista, setLista] = useState(itens);
  const [pendente, iniciarTransicao] = useTransition();

  // Reabrir depois de um refresh precisa partir da ordem que está no banco,
  // não da que ficou em memória da vez anterior.
  useEffect(() => {
    if (aberto) {
      setLista(itens);
    }
  }, [aberto, itens]);

  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates
    })
  );

  const aoSoltar = (evento: DragEndEvent) => {
    const { active, over } = evento;

    if (!over || active.id === over.id) {
      return;
    }

    setLista((atual) => {
      const de = atual.findIndex((item) => item.id === active.id);
      const para = atual.findIndex((item) => item.id === over.id);
      return de < 0 || para < 0 ? atual : arrayMove(atual, de, para);
    });
  };

  const salvar = () => {
    iniciarTransicao(async () => {
      const resultado = await aoSalvar(lista.map((item) => item.id));

      if (!resultado.ok) {
        toast.error(resultado.erro ?? 'Não foi possível salvar a ordem.');
        return;
      }

      toast.success('Ordem atualizada.');
      setAberto(false);
      router.refresh();
    });
  };

  return (
    <Dialog open={aberto} onOpenChange={setAberto}>
      <DialogTrigger asChild>
        <Button variant='outline' disabled={itens.length < 2}>
          <ArrowUpDown className='mr-2 size-4' />
          {rotuloBotao}
        </Button>
      </DialogTrigger>

      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>

        <DndContext
          sensors={sensores}
          collisionDetection={closestCenter}
          modifiers={[restrictToVerticalAxis, restrictToParentElement]}
          onDragEnd={aoSoltar}
        >
          <SortableContext
            items={lista.map((item) => item.id)}
            strategy={verticalListSortingStrategy}
          >
            <ul className='max-h-80 space-y-2 overflow-y-auto pr-1'>
              {lista.map((item) => (
                <Linha key={item.id} item={item} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>

        <DialogFooter>
          <Button
            variant='ghost'
            onClick={() => setAberto(false)}
            disabled={pendente}
          >
            Cancelar
          </Button>
          <Button onClick={salvar} disabled={pendente}>
            {pendente ? <Loader2 className='mr-2 size-4 animate-spin' /> : null}
            Salvar ordem
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
