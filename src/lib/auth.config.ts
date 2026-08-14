import { randomBytes } from 'crypto';
import { NextAuthConfig, type Session, type User } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import GoogleProvider from 'next-auth/providers/google';
import bcrypt from 'bcryptjs';
import { JWT } from 'next-auth/jwt';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { logger } from '@/lib/logger';
import { ipDaRequisicao, REGRAS, verificarRateLimit } from '@/lib/rate-limit';
import { isUserRole, USER_ROLES } from '@/lib/roles';

const CredentialsSchema = z.object({
  email: z.string().trim().email('Email invalido').toLowerCase(),
  password: z.string().min(1, 'A senha e obrigatoria')
});

const DUMMY_PASSWORD_HASH =
  '$2b$10$C6UzMDM.H6dfI/f/IKcEeO6qoJQ7F9FbZuM6nG7K5Vtya0JdQ0p1C';

function mapRole(role: unknown) {
  return isUserRole(role) ? role : USER_ROLES.CLIENTE;
}

function fallbackName(email: string) {
  return email.split('@')[0] || 'Cliente';
}

const authConfig = {
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60
  },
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
      ): Promise<User | null> {
        try {
          const { email, password } = CredentialsSchema.parse(credentials);

          // Duas contagens independentes: por IP (impede varrer muitas contas
          // de uma origem) e por email (impede força bruta distribuída contra
          // uma conta específica). Checar antes do bcrypt também evita gastar
          // CPU com tentativa que já seria recusada.
          const [porIp, porEmail] = await Promise.all([
            verificarRateLimit(REGRAS.login, `ip:${ipDaRequisicao(request)}`),
            verificarRateLimit(REGRAS.login, `email:${email}`)
          ]);

          if (!porIp.permitido || !porEmail.permitido) {
            logger.warn('Login bloqueado por rate limit', {
              email,
              porIp: porIp.permitido,
              porEmail: porEmail.permitido
            });
            return null;
          }

          const user = await prisma.usuario.findFirst({
            where: {
              email: {
                equals: email,
                mode: 'insensitive'
              }
            }
          });

          const passwordHash = user?.senha ?? DUMMY_PASSWORD_HASH;
          const validPassword = await bcrypt.compare(password, passwordHash);

          if (!user || !validPassword) {
            return null;
          }

          return {
            id: user.id,
            name: user.nome,
            email: user.email ?? undefined,
            image: user.foto ?? undefined,
            nome: user.nome,
            foto: user.foto ?? undefined,
            role: mapRole(user.role)
          };
        } catch {
          return null;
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
        token.role = mapRole(user.role);
      }
      return token;
    },
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google') {
        const email = user.email?.trim().toLowerCase() ?? '';
        const name = user.name?.trim() || fallbackName(email);
        const image = user.image ?? '';
        const googleProfile = profile as { email_verified?: boolean } | null;

        if (!email) {
          return false;
        }

        if (googleProfile?.email_verified === false) {
          return false;
        }

        const existingUser = await prisma.usuario.findFirst({
          where: {
            email: {
              equals: email,
              mode: 'insensitive'
            }
          }
        });

        const dbUser =
          existingUser ??
          (await prisma.usuario.create({
            data: {
              nome: name,
              email,
              senha: await bcrypt.hash(randomBytes(32).toString('hex'), 12),
              foto: image,
              role: USER_ROLES.CLIENTE
            }
          }));

        user.id = dbUser.id;
        user.role = mapRole(dbUser.role);
        user.name = dbUser.nome;
        user.image = dbUser.foto;
        user.email = dbUser.email;
      }
      return true;
    },
    async session({ session, token }: { session: Session; token: JWT }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.email = token.email as string;
        session.user.image = token.foto as string;
        session.user.name = token.name as string;
        session.user.role = mapRole(token.role);
      }
      return session;
    }
  }
} satisfies NextAuthConfig;

export default authConfig;
