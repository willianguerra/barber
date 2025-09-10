import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  const usuarios = await prisma.usuario.findMany({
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
      picturePath: user.foto || null, // Se não houver foto, retorna null
      role: user.role || 'user' // Define um valor padrão para role se não existir
    };
  });

  return NextResponse.json(users);
}
