'use client';
import { ColumnDef } from '@tanstack/react-table';
import Image from 'next/image';
import { CellAction } from './cell-action';
import type { ServicoFrontend } from '../servicos-listing';

export const columns: ColumnDef<ServicoFrontend>[] = [
  {
    accessorKey: 'foto',
    header: 'Foto',
    cell: ({ row }) => {
      return (
        <div className='relative aspect-square h-16 w-16'>
          {' '}
          {/* define tamanho fixo */}
          <Image
            src={row.getValue('foto')}
            alt={row.getValue('nome')}
            fill
            className='rounded-lg object-cover'
            sizes='64px'
          />
        </div>
      );
    }
  },
  {
    accessorKey: 'nome',
    header: 'Nome'
  },
  {
    accessorKey: 'duracao',
    header: 'Duração (minutos)'
  },
  {
    accessorKey: 'preco',
    header: 'Preço',
    cell: (info) => {
      const preco = info.getValue<number>();
      return preco ? `R$ ${preco.toFixed(2)}` : '-';
    }
  },
  {
    id: 'actions',
    cell: ({ row }) => <CellAction data={row.original} />
  }
];
