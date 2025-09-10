import { NextAuthConfig, type Session } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import { PrismaClient, Usuario } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { JWT } from 'next-auth/jwt';
import { z } from 'zod';

const prisma = new PrismaClient();

const CredentialsSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres')
});

const authConfig = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? ''
    }),
    CredentialsProvider({
      credentials: {
        email: {
          type: 'email'
        },
        password: {
          type: 'password'
        }
      },
      async authorize(
        credentials: Partial<Record<'email' | 'password', unknown>>,
        request: Request
      ): Promise<Usuario | null> {
        try {
          CredentialsSchema.parse(credentials);

          const email = credentials?.email as string;
          const password = credentials?.password as string;

          const user = await prisma.usuario.findUnique({
            where: { email }
          });

          if (!user) {
            throw new Error('Usuário não encontrado');
          }

          if (!password) {
            throw new Error('Credenciais inválidas');
          }

          const validPassword = await bcrypt.compare(password, user.senha);
          if (!validPassword) {
            throw new Error('Credenciais inválidas');
          }

          return user;
        } catch (error: any) {
          throw new Error('Credenciais inválidas');
        }
      }
    })
  ],
  secret: process.env.NEXTAUTH_SECRET,
  pages: {
    signIn: '/'
  },
  callbacks: {
    async jwt({ token, user }: { token: JWT; user?: any }) {
      if (user) {
        token.id = user.id as string;
        token.email = user.email as string;
        token.foto = (user.foto || user.image) as string;
        token.name = (user.nome || user.name) as string;
        token.role = user.role as string;
      }
      return token;
    },
    async signIn({ user, account }) {
      if (account?.provider === 'google') {
        const email = user.email ?? '';
        const name = user.name ?? '';

        if (!email) {
          throw new Error('Email inválido no login social');
        }

        let existingUser = await prisma.usuario.findUnique({
          where: { email }
        });

        if (!existingUser) {
          const formData = new FormData();
          formData.append('nome', name);
          formData.append('email', email);
          formData.append('senha', '123456');
          formData.append('google', 'true');
          formData.append('image', user.image ?? '');

          const response = await fetch(
            `${process.env.NEXTAUTH_URL}/api/auth/cadastro`,
            {
              method: 'POST',
              body: formData
            }
          );

          if (!response.ok) {
            throw new Error('Erro ao cadastrar usuário');
          }

          existingUser = await prisma.usuario.findUnique({ where: { email } });
        }
        if (existingUser) {
          user.id = existingUser.id;
          user.role = existingUser.role;
          user.name = existingUser.nome;
          user.image = existingUser.foto;
          user.email = existingUser.email;
        }
      }
      return true;
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.image = token.foto as string;
        session.user.name = token.name as string;
        session.user.role = token.role as string;
      }
      return session;
    }
  }
} satisfies NextAuthConfig;

export default authConfig;
