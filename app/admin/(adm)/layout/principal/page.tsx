'use client';
import { Button } from '@/app/_components/ui/button';
import { Card, CardContent, CardHeader } from '@/app/_components/ui/card';
import { FaPlus } from 'react-icons/fa6';
import { DataTable } from '../../_components/DataTable';
import { DataTableColumn } from '@/app/@types/DatatableProps';
import { PageTitle } from '../../_components/PageTitle';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Row } from '@tanstack/react-table';
import { ContentLayout } from '../../_components/admin-panel/content-layout';
import axios from 'axios';
import { toast } from 'react-toastify';
import { getPrincipais } from '../../actions/principal/get-principal';

export default function Principal() {
	const [dados, setDados] = useState<any>([]);
	const router = useRouter();

	const columnsPrincipal = [
		{ title: 'Id', accessorKey: 'id', header: 'id' },
		{ title: 'Botao', accessorKey: 'botao', header: 'botao' },
		{ title: 'Link', accessorKey: 'link', header: 'link' },
		{ title: 'Descrição', accessorKey: 'descricao', header: 'descricao' },
		{ title: 'Opções', accessorKey: 'opcao', header: 'opcao' },
	] as DataTableColumn[];

	function handleEdit(row: Row<any>) {
		router.push(`principal/${row.original.id}`);
	}
	async function handleDelete(row: Row<any>) {
		const funcionarioResponse = await axios.post('/api/delete_principal', {
			id: row.original.id,
		});
		if (funcionarioResponse.status === 200) { 
			toast.success('Área principal deletado com sucesso!', {autoClose: 1000});
			getPrincipais().then((resp) => {
				setDados(resp ?? []);
			});
			return;
		}

	}

	function handleCreateNew() {
		router.push('principal/create');
	}

	const botaoOpcoes = {
		data: [
			{ title: 'Editar', action: handleEdit },
			{ title: 'Excluir', action: handleDelete },
		],
		index: 5,
	};
	useEffect(() => {
		getPrincipais().then((resp) => {
			setDados(resp ?? []);
		});
	}, []);

	return (
		<ContentLayout title="Área Principal">
			<div className="flex items-center gap-4">
				<PageTitle title={'Área Principal'} />
			</div>
			<Card>
				<CardHeader>
					<div className="flex flex-wrap gap-2">
						<Button
							className={'gap-2'}
							size={'lg'}
							variant="destructive"
							onClick={() => handleCreateNew()}
						>
							<FaPlus size={24} />
              Novo
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					<div className="grid grid-cols-1 gap-4">
						{/* {containers && (
              <div className="grid-cols-1 row-span-2">
                <DataTable botaoOpcoes={botaoOpcoes} columns={colunasContainers} data={containers} />
              </div>
            )} */}
						{dados && (
							<div className="grid-cols-1 row-span-2">
								<DataTable
									botaoOpcoes={botaoOpcoes}
									columns={columnsPrincipal}
									data={dados}
								/>
							</div>
						)}
					</div>
				</CardContent>
			</Card>
		</ContentLayout>
	);
}
