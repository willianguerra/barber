import { searchParamsCache } from '@/lib/searchparams';
import { DataTable as ServicoTable } from '@/components/ui/table/data-table';
import { columns } from './servicos-tables/columns';
import { BuscarServicos } from '../actions/get-servicos';
import type { Servico } from '@prisma/client';

type ServicoListingPage = {};

export type ServicoFrontend = Omit<Servico, 'preco'> & {
  preco: number;
};

export default async function ServicoListingPage({}: ServicoListingPage) {
  // Showcasing the use of search params cache in nested RSCs
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('q');
  const pageLimit = searchParamsCache.get('limit');

  const servicos: ServicoFrontend[] = await BuscarServicos();

  return (
    <ServicoTable<ServicoFrontend, any>
      columns={columns}
      data={servicos}
      totalItems={servicos.length}
      pageSizeOptions={[10, 20, 30]}
    />
  );
}
