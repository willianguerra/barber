'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PrincipalSchema } from './PrincipalSchema';
import { Button } from '@/app/_components/ui/button';
import { Label } from '@/app/_components/ui/label';
import { Input } from '@/app/_components/ui/input';
import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { InputFormValidations } from '../../../_components/Forms/InputFormValidations';
import { Form } from '@/app/_components/ui/form';
import { deleteImage } from '../../../actions/delete-image';
import { ContentLayout } from '../../../_components/admin-panel/content-layout';
import { Card, CardContent } from '@/app/_components/ui/card';
import { getPrincipal } from '../../../actions/principal/get-principal';
import { updatePrincipal } from '../../../actions/principal/update-principal';
import { deletePrincipal } from '../../../actions/principal/delete-principal';

interface PrincipalPageProps {
  params: {
    id?: string
  }
}

export default function CreatePrincipal({ params }: PrincipalPageProps) {
	const [principal, setPrincipal] = useState(undefined);
	const [imagem, setImagem] = useState<File | null>(null);
	const [imagePath, setImagePath] = useState<string>('');
	const router = useRouter();
	const form = useForm({
		resolver: zodResolver(PrincipalSchema),
		defaultValues: {
			descricao: '',
			botao: '',
			link: '',
		},
	});

	const onSubmit = async (values: z.infer<typeof PrincipalSchema>) => {
		if (principal && params.id) {
			console.log(principal, params.id);
			const body = {
				...values,
				id: params.id,
			};
			const principalResponse = await axios.post('/api/update_Principal', body);
			const { success } = principalResponse.data;
			if (success) {
				if (imagem) {
					console.log(imagem);
					await deleteImage(imagePath);
					const formData = new FormData();
					formData.append('file', imagem);
					formData.append('folderName', 'Principal');
					formData.append('id', params.id);

					const uploadResponse = await axios.post('/api/upload?', formData, {
						headers: {
							'Content-Type': 'multipart/form-data',
						},
					});

					const { fileUrl } = uploadResponse.data;

					const atualizado = await updatePrincipal({
						id: Number(params.id),
						imagem: fileUrl,
					});
					if (atualizado) {
						toast.success('Área principal atualizada com sucesso!', {
							onClose: () => router.push('/admin/layout/principal'),
							autoClose: 1000,
						});
						return;
					}
					toast.error('Erro ao atualizar o área principal.', {
						autoClose: 1000,
					});
					return;
				}
				toast.success('Área principal atualizada com sucesso!', {
					onClose: () => router.push('/admin/layout/principal'),
					autoClose: 1000,
				});
				return;
			}
		} else {
			if (!imagem) {
				toast.error('Por favor, escolha uma imagem para a área principal.', {
					autoClose: 1000,
				});
				return;
			}
			let idReserva;

			try {
				const principalResponse = await axios.post('/api/principal', values);
				const { success, id } = principalResponse.data;

				if (success && id) {
					idReserva = id;

					const formData = new FormData();
					formData.append('file', imagem);
					formData.append('folderName', 'principal');
					formData.append('id', id);

					const uploadResponse = await axios.post('/api/upload?', formData, {
						headers: {
							'Content-Type': 'multipart/form-data',
						},
					});

					const { fileUrl } = uploadResponse.data;

					const atualizado = await updatePrincipal({ id, imagem: fileUrl });
					if (atualizado) {
						toast.success('Área principal gravada com sucesso!', {
							onClose: () => router.push('/admin/layout/principal'),
							autoClose: 1000,
						});
						return;
					} else {
						await deletePrincipal({ id });
					}
				} else {
					await deletePrincipal({ id });
					toast.error('Erro ao salvar o área principal.', {
						autoClose: 1000,
					});
					return;
				}
			} catch (error) {
				await deletePrincipal({ id: idReserva });
				toast.error('Erro ao salvar o área principal.', {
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
			getPrincipal(params.id).then(async (resp) => {
				if (resp) {
					if (resp?.id) {
						setPrincipal(resp as any);
						form.reset({
							descricao: resp.descricao,
							botao: resp.botao,
							link: resp.link,
						});
						setImagePath(resp.imagem ?? '');
					}
				}
			});
		}
	}, [params.id]);

	return (
		<ContentLayout title="Área principal">
			<Card>
				<CardContent className="pt-4">
					<Form {...form}>
						<form onSubmit={form.handleSubmit(onSubmit)} className="w-full">
							<div className="grid grid-cols-2 gap-4 mb-2">
								<InputFormValidations
									form={form}
									placeholder="Botão"
									label="Botão"
									name="botao"
								/>
								<InputFormValidations
									form={form}
									placeholder="Link"
									label="Link"
									name="link"
								/>
							</div>
							<div className="grid grid-cols-1 gap-4 mb-2">
								<InputFormValidations
									form={form}
									placeholder="Descrição"
									label="Descrição"
									name="descricao"
								/>
							</div>
							<div className="grid grid-cols-1 gap-4 mb-2">
								<div>
									<Label htmlFor="imagem">Imagem</Label>
									<Input
										onChange={handleFileChange}
										name="imagem"
										type="file"
									/>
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
