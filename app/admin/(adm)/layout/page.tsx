'use client';
import { Button } from '@/app/_components/ui/button';
import { Card, CardContent, CardHeader } from '@/app/_components/ui/card';
import {  FaPlus } from 'react-icons/fa6';
import { DataTable } from '../_components/DataTable';
import { DataTableColumn } from '@/app/@types/DatatableProps';
import { PageTitle } from '../_components/PageTitle';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Row } from '@tanstack/react-table';
import { getFuncionarios } from '../actions/funcionarios/get-funcionarios';
import { ContentLayout } from '../_components/admin-panel/content-layout';
import axios from 'axios';
import { toast } from 'react-toastify';

export default function Funcionarios() {
	const [dados, setDados] = useState<any>([]);
	const router = useRouter();

	const columnsFuncionarios = [
		{ title: 'Id', accessorKey: 'id', header: 'id' },
		{ title: 'Nome', accessorKey: 'nome', header: 'nome' },
		{ title: 'Código OAB', accessorKey: 'oab', header: 'oab' },
		{ title: 'Atividade', accessorKey: 'atividade', header: 'atividade' },
		{ title: 'Descrição', accessorKey: 'descricao', header: 'descricao' },
		// { title: 'Imagem', accessorKey: "imagem", header: "imagem" },
		{ title: 'Opções', accessorKey: 'opcao', header: 'opcao' },
	] as DataTableColumn[];

	function handleEdit(row: Row<any>) {
		router.push(`funcionarios/${row.original.id}`);
	}
	async function handleDelete(row: Row<any>) {
		const funcionarioResponse = await axios.post('/api/delete_funcionarios', {
			id: row.original.id,
		});
		if (funcionarioResponse.status === 200) { 
			toast.success('Funcionário deletado com sucesso!', {autoClose: 1000});
			getFuncionarios().then((resp) => {
				setDados(resp ?? []);
			});
			return;
		}

	}

	function handleCreateNew() {
		router.push('funcionarios/create');
	}

	const botaoOpcoes = {
		data: [
			{ title: 'Editar', action: handleEdit },
			{ title: 'Excluir', action: handleDelete },
		],
		index: 5,
	};
	useEffect(() => {
		getFuncionarios().then((resp) => {
			setDados(resp ?? []);
		});
	}, []);

	return (
		<ContentLayout title="Funcionários">
			<div className="flex items-center gap-4">
				<PageTitle title={'Funcionários'} />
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
									columns={columnsFuncionarios}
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
