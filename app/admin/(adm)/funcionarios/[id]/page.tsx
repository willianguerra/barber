'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { FuncionariosSchema } from './FuncionariosSchema';
import { Button } from '@/app/_components/ui/button';
import { Label } from '@/app/_components/ui/label';
import { Input } from '@/app/_components/ui/input';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { InputFormValidations } from '../../_components/Forms/InputFormValidations';
import { Form } from '@/app/_components/ui/form';
import { updateFuncionarios } from '../../actions/funcionarios/update-funcionarios';
import { deleteFuncionarios } from '../../actions/funcionarios/delete-funcionarios';
import { getFuncionario } from '../../actions/funcionarios/get-funcionarios';
import { deleteImage } from '../../actions/delete-image';
import { ContentLayout } from '../../_components/admin-panel/content-layout';
import { Card, CardContent } from '@/app/_components/ui/card';

interface FuncionariosPageProps {
  params: {
    id?: string
  }
}

export default function CreateFuncionarios({ params }: FuncionariosPageProps) {
	const [funcionario, setFuncionario] = useState(undefined);
	const [imagem, setImagem] = useState<File | null>(null);
	const [imagePath, setImagePath] = useState<string>('');
	const router = useRouter();
	const form = useForm({
		resolver: zodResolver(FuncionariosSchema),
		defaultValues: {
			atividade: '',
			nome: '',
			descricao: '',
			oab: '',
		},
	});

	const onSubmit = async (values: z.infer<typeof FuncionariosSchema>) => {
		if (funcionario && params.id) {
			const body = {
				...values,
				id: params.id,
			};
			const funcionarioResponse = await axios.post(
				'/api/update_funcionarios',
				body,
			);
			const { success } = funcionarioResponse.data;
			if (success) {
				if (imagem) {
					if (imagePath !== '') {
						await deleteImage(imagePath);
					}
					const formData = new FormData();
					formData.append('file', imagem);
					formData.append('folderName', 'funcionarios');
					formData.append('id', params.id);

					const uploadResponse = await axios.post('/api/upload?', formData, {
						headers: {
							'Content-Type': 'multipart/form-data',
						},
					});

					const { fileUrl } = uploadResponse.data;

					const atualizado = await updateFuncionarios({
						id: Number(params.id),
						imagem: fileUrl,
					});
					if (atualizado) {
						toast.success('Funcionario atualizado com sucesso!', {
							onClose: () => router.push('/admin/funcionarios'),
							autoClose: 1000,
						});
						return;
					}
					toast.error('Erro ao atualizar o funcionário.', {
						autoClose: 1000,
					});
					return;
				}
				toast.success('Funcionario atualizado com sucesso!', {
					onClose: () => router.push('/admin/funcionarios'),
					autoClose: 1000,
				});
				return;
			}
		} else {
			if (!imagem) {
				toast.error('Por favor, escolha uma imagem para o Funcionario.', {
					autoClose: 1000,
				});
				return;
			}
			let idReserva;

			try {
				const funcionarioResponse = await axios.post(
					'/api/funcionarios',
					values,
				);
				const { success, id } = funcionarioResponse.data;

				if (success && id) {
					idReserva = id;

					const formData = new FormData();
					formData.append('file', imagem);
					formData.append('folderName', 'funcionarios');
					formData.append('id', id);

					const uploadResponse = await axios.post('/api/upload?', formData, {
						headers: {
							'Content-Type': 'multipart/form-data',
						},
					});

					const { fileUrl } = uploadResponse.data;

					const atualizado = await updateFuncionarios({ id, imagem: fileUrl });
					if (atualizado) {
						toast.success('Funcionario gravado com sucesso!', {
							onClose: () => router.push('/admin/funcionarios'),
							autoClose: 1000,
						});
						return;
					} else {
						await deleteFuncionarios({ id });
					}
				} else {
					await deleteFuncionarios({ id });
					toast.error('Erro ao salvar o funcionário.', {
						autoClose: 1000,
					});
					return;
				}
			} catch (error) {
				await deleteFuncionarios({ id: idReserva });
				toast.error('Erro ao salvar o funcionário.', {
					autoClose: 1000,
				});
				return;
			}
		}
	};

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files) {
			setImagem(e.target.files[0]);
		}
	};

	useEffect(() => {
		if (params.id) {
			getFuncionario(params.id).then(async (resp) => {
				if (resp) {
					if (resp?.id) {
						setFuncionario(resp as any);
						form.reset({
							atividade: resp.atividade,
							nome: resp.nome,
							descricao: resp.descricao,
							oab: resp.oab,
						});
						setImagePath(resp.imagem ?? '');
					}
				}
			});
		}
	}, [params.id]);

	return (
		<ContentLayout title='Funcionários'>
			<Card>
				<CardContent className='pt-4'>

					<Form {...form}>
						<form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
							<div className="grid grid-cols-2 gap-4 mb-2">
								<InputFormValidations
									form={form}
									placeholder="Nome"
									label="Nome"
									name="nome"
								/>
								<InputFormValidations
									form={form}
									placeholder="Codigo OAB"
									label="Codigo OAB"
									name="oab"
								/>
							</div>
							<div className="grid grid-cols-2 gap-4 mb-2">
								<InputFormValidations
									form={form}
									placeholder="Atividade"
									label="Atividade"
									name="atividade"
								/>
								<InputFormValidations
									form={form}
									placeholder="Descrição"
									label="Descrição"
									name="descricao"
								/>
							</div>
							<div className="grid grid-cols-1 gap-4 mb-2">
								<div>
									<Label htmlFor="imagem">Foto</Label>
									<Input onChange={handleFileChange} name="imagem" type="file" />
								</div>
							</div>
							<div className="flex justify-end gap-2">
								<Button variant="outline" size="lg" type="button">
                  Voltar
								</Button>
								<Button variant="destructive" size="lg" type="submit">
                  Gravar
								</Button>
							</div>
						</form>
					</Form>
				</CardContent>
			</Card>
		</ContentLayout>
	);
}
