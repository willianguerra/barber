import { searchParamsCache } from '@/lib/searchparams';
import { DataTable as FuncionarioTable } from '@/components/ui/table/data-table';
import { columns } from './funcionarios-tables/columns';
import { BuscarFuncionarios } from '../actions/get-funcionarios';
import type { Funcionario } from '@prisma/client';

type FuncionarioListingPage = {};

export default async function FuncionarioListingPage({}: FuncionarioListingPage) {
  // Showcasing the use of search params cache in nested RSCs
  const page = searchParamsCache.get('page');
  const search = searchParamsCache.get('q');
  const pageLimit = searchParamsCache.get('limit');

  const funcionarios: Funcionario[] = await BuscarFuncionarios();

  return (
    <FuncionarioTable<Funcionario, any>
      columns={columns}
      data={funcionarios}
      totalItems={funcionarios.length}
      pageSizeOptions={[10, 20, 30]}
    />
  );
}
