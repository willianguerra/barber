import { forbiddenResponse, requireAdminSession } from '@/lib/auth-guards';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  const session = await requireAdminSession();

  if (!session) {
    return forbiddenResponse();
  }

  const usuarios = await prisma.usuario.findMany({
    where: {
      ativo: true
    },
    select: {
      id: true,
      nome: true,
      email: true,
      foto: true,
      telefone: true,
      role: true
    },
    orderBy: {
      nome: 'asc'
    }
  });

  const users = usuarios.map((user) => {
    return {
      id: user.id,
      name: user.nome,
      email: user.email,
      telefone: user.telefone,
      picturePath: user.foto || null,
      role: user.role || 'cliente'
    };
  });

  return NextResponse.json(users);
}
