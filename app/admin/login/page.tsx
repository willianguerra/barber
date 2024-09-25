'use client';
import { zodResolver } from '@hookform/resolvers/zod';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useContext, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Separator } from '../../_components/ui/separator';
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormLabel,
	FormMessage,
} from '../../_components/ui/form';
import { Input } from '../../_components/ui/input';
import { AuthContext } from '@/app/_providers/adminAuthProvider';
import SubmitButton from '../(adm)/_components/Auth/SubmitButton';
import HookFormPasswordInput from '../(adm)/_components/Auth/HookFormPasswordInput';

const loginFormSchema = z.object({
	email: z.string().email({ message: 'Usuário inválido' }),
	password: z.string().min(6, { message: 'Senha incorreta!' }),
});

type LoginFormType = z.infer<typeof loginFormSchema>;

export default function Login() {
	const [isFormLoading, setIsFormLoading] = useState<boolean>(false);
	const [message, setMessage] = useState<string>('');
	const router = useRouter();
	const { signIn } = useContext(AuthContext);

	const form = useForm<LoginFormType>({
		resolver: zodResolver(loginFormSchema),
		defaultValues: {
			email: '',
			password: '',
		},
	});

	async function onSubmit(values: LoginFormType) {
		setIsFormLoading(true);
		const signupResponse = await signIn({ usuario: values.email, senha: values.password }) === 200;
		if (signupResponse) {
			router.push('/admin/funcionarios');
		} else {
			setMessage('Erro ao logar favor validar as credenciais!');
		}
		setIsFormLoading(false);
		form.reset();
	}

	return (
		<div className="w-full lg:grid lg:grid-cols-8 min-h-screen">
			<div className="hidden bg-muted lg:block col-span-3">
				<Image
					src="/light-pattern.jpg"
					alt="Image"
					width="1920"
					height="1080"
					className="h-full w-full object-cover dark:brightness-[0.2] dark:grayscale"
				/>
			</div>

			<div className="flex items-center justify-center py-12 col-span-5">
				<div className="mx-auto grid max-w-lg w-full gap-6 px-4">
					<div className="grid gap-2 text-center">
						<h1 className="text-5xl font-bold text-left">Bem vindo de volta! 👋</h1>
						<p className="text-balance text-left text-muted-foreground">
							Insira suas credenciais para prosseguir
						</p>
					</div>
					<Separator />
					<Form {...form}>
						<form onSubmit={(e) => {
							e.preventDefault(); // Prevenir comportamento padrão
							form.handleSubmit(onSubmit)(e); // Chamando o handleSubmit do React Hook Form
						}}
						className="grid gap-4">
							<FormField
								control={form.control}
								name="email"
								render={({ field }) => (
									<div className="flex-1 grid gap-2">
										<FormItem>
											<FormLabel>Email</FormLabel>
											<FormControl>
												<Input placeholder="Email" {...field} />
											</FormControl>
											<FormMessage />
										</FormItem>
									</div>
								)}
							/>
							<HookFormPasswordInput form={form} />
							{message ? <p className="text-red-600">{message}</p> : null}
							<SubmitButton loading={isFormLoading} buttonTitle="Login" />
						</form>
					</Form>
				</div>
			</div>
		</div>
	);
}