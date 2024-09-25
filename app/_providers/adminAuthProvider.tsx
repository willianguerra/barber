'use client';
import { createContext, useState, ReactNode } from 'react';
import axios from 'axios';
import { UserAuthenticatedProps, UserLoginProps } from '@/app/@types/UserProps';

interface AdminAuthProviderProps {
	children: ReactNode;
}

export const AuthContext = createContext<any>(undefined);

export const AdminAuthProvider: React.FC<AdminAuthProviderProps> = ({ children }) => {
	const storedUser = typeof window !== 'undefined' ? localStorage.getItem('AUTH_STACK_BARBER') : null;
	const [user, setUser] = useState<UserAuthenticatedProps | null>(storedUser ? JSON.parse(storedUser) : null);

	const signIn = async ({ usuario, senha }: UserLoginProps) => {
		try {
			const response = await axios.post('/api/login', { usuario, senha });

			if (response.status === 403) {
				return 403;
			}
			if (!response || response.status !== 200) {
				return 400;
			}

			localStorage.setItem('AUTH_STACK_BARBER', JSON.stringify(response.data));

			setUser(response.data);

			return 200;
		} catch (err: any) {
			return err?.request?.status ?? 400;
		}
	};

	const logOut = async () => {
		localStorage.removeItem('AUTH_STACK_BARBER');
		setUser(null);
	};

	return (
		<AuthContext.Provider value={{ user, signIn, logOut }}>
			{children}
		</AuthContext.Provider>
	);
};
