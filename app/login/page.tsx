'use client';
import { Button } from '@/app/_components/ui/button';
import { Input } from '@/app/_components/ui/input';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Bounce, toast } from 'react-toastify';

export default function Login() {
	const [usuario, setUsuario] = useState('');
	const [senha, setSenha] = useState('');
	const [loadingButton, setLoadingButton] = useState(false);
	const router = useRouter();

	async function signIn(usuario: string, senha: string) {
		console.log(usuario, senha);
		return true;
	}

	async function handleSignIn() {
		try {
			setLoadingButton(true);

			if (!usuario || !senha) {
				toast.warning('Usuário ou senha não informados!', {
					position: 'top-right',
					autoClose: 5000,
					hideProgressBar: false,
					closeOnClick: true,
					pauseOnHover: true,
					draggable: true,
					transition: Bounce,
					onClose: () => setLoadingButton(false),
				});
				return;
			}

			const logado = await signIn( usuario, senha );

			if (logado) {
				toast.success('Logado com sucesso!', {
					position: 'top-right',
					autoClose: 1000,
					hideProgressBar: false,
					closeOnClick: true,
					pauseOnHover: true,
					draggable: true,
					transition: Bounce,
					onClose: () => router.push('/admin/clientes'),
				});
			} else {
				toast.warning('Usuário ou senha incorretos!', {
					position: 'top-right',
					autoClose: 5000,
					hideProgressBar: false,
					closeOnClick: true,
					pauseOnHover: true,
					draggable: true,
					transition: Bounce,
					onClose: () => setLoadingButton(false),
				});
			}
		} catch (error) {
			console.error('Erro Login: ', error);
		}
	}

	return (
		<div className="flex justify-between bg-bg-login bg-cover bg-no-repeat">
			<div className="w-[0%] md:w-[0%] lg:w-[41.6667%] h-screen" style={{ backdropFilter: 'blur(4px)' }}></div>
			<div className="p-4 lg:p-16 w-[100%] md:w-[100%] lg:w-[41.6667%]  h-screen flex flex-col items-start bg-loginBack">
				<div className="flex flex-col items-center justify-center h-full w-full">
					<Image width={120} height={60} src="/logo.png" alt='logo' />

					<div className="mt-12 w-[320px] lg:w-[400px]">
						<p className="mb-8 text-xl text-center">Autentique-se no Gerenciador SAAS</p>

						<div className="mb-2 gap-2">
							<label htmlFor="txtUsuario" className="font-semibold text-base">Usuário</label>
							<Input
								type="text"
								className="form-control block w-[320px] lg:w-[400px] h-[53px] px-4 py-3 text-base bg-inputLogin font-normal bg-clip-padding border border-solid rounded transition ease-in-out m-0 mt-2  focus:border-red-600 focus:outline-none"
								id="txtUsuario"
								value={usuario}
								onChange={(e) => setUsuario(e.target.value)}
								placeholder="Usuário"
							/>
						</div>
						<div className="mb-2">
							<label htmlFor="txtSenha" className="font-bold">Senha</label>
							<Input
								type="password"
								className="form-control block w-[320px] lg:w-[400px] h-[53px] px-4 py-3 text-base bg-inputLogin font-normal bg-clip-padding border border-solid rounded transition ease-in-out m-0 mt-2 focus:border-red-600 focus:outline-none"
								id="txtSenha"
								value={senha}
								onChange={(e) => setSenha(e.target.value)}
								placeholder="Senha"
							/>
						</div>

						<div className="text-center pt-1 mt-8 mb-4 pb-1">
							<Button type="button" disabled={loadingButton} variant={'destructive'} onClick={() => handleSignIn()} size={'2xl'} style={{ borderRadius: '4px' }}>Entrar</Button>
						</div>
					</div>
				</div>
			</div>
		</div>
	);
}
