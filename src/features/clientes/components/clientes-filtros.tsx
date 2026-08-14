'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useDebounce } from '@/hooks/use-debounce';

/**
 * Filtros na URL: o estado da listagem fica compartilhável e sobrevive ao
 * recarregar a página. A busca é debounced para não disparar uma consulta a
 * cada tecla.
 */
export function ClientesFiltros({
  buscaInicial,
  statusInicial
}: {
  buscaInicial: string;
  statusInicial: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [busca, setBusca] = useState(buscaInicial);
  const buscaDebounced = useDebounce(busca, 350);

  useEffect(() => {
    const parametros = new URLSearchParams(searchParams.toString());

    if (buscaDebounced) {
      parametros.set('busca', buscaDebounced);
    } else {
      parametros.delete('busca');
    }

    // Qualquer mudança de filtro volta para a primeira página.
    parametros.delete('pagina');

    const query = parametros.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
    // `searchParams` muda a cada navegação; incluí-lo reexecutaria o efeito em
    // laço, então a busca debounced é a única dependência real aqui.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buscaDebounced]);

  function mudarStatus(valor: string) {
    const parametros = new URLSearchParams(searchParams.toString());

    if (valor === 'todos') {
      parametros.delete('status');
    } else {
      parametros.set('status', valor);
    }

    parametros.delete('pagina');

    const query = parametros.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  }

  return (
    <div className='flex flex-col gap-3 sm:flex-row'>
      <div className='relative flex-1'>
        <Search
          className='text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2'
          aria-hidden
        />
        <Input
          className='pl-9'
          placeholder='Buscar por nome, telefone ou email…'
          aria-label='Buscar clientes'
          value={busca}
          onChange={(evento) => setBusca(evento.target.value)}
        />
      </div>

      <Select value={statusInicial} onValueChange={mudarStatus}>
        <SelectTrigger className='sm:w-44' aria-label='Filtrar por status'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value='todos'>Todos</SelectItem>
          <SelectItem value='ativos'>Ativos</SelectItem>
          <SelectItem value='inativos'>Inativos</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
