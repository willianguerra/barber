import NextAuth, { DefaultSession } from 'next-auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      image: string;
      role: string;
    };
  }

  interface User {
    id: string;
    name: string;
    name: string;
    email: string;
    image?: string;
    role?: string;
  }

  interface CredentialsInputs {
    email: string;
    password: string;
  }
}
