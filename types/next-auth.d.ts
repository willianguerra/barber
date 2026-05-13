import NextAuth, { DefaultSession } from 'next-auth';
import { UserRole } from '@/lib/roles';

declare module 'next-auth' {
  interface Session {
    user: DefaultSession['user'] & {
      id: string;
      role: UserRole;
    };
  }

  interface User {
    id: string;
    nome?: string;
    foto?: string;
    name?: string;
    email?: string;
    image?: string;
    role?: UserRole;
  }

  interface CredentialsInputs {
    email: string;
    password: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    foto?: string;
    role?: UserRole;
  }
}
