import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const prisma = new PrismaClient();
const JWT_SECRET = process.env.JWT_SECRET || 'chave_secreta'; // Defina isso no seu .env

export async function POST(req: Request) {
  try {
    const { email, senha } = await req.json();

    const usuario = await prisma.usuario.findUnique({ where: { email } });

    if (!usuario) {
      return NextResponse.json(
        { erro: 'Usuário não encontrado' },
        { status: 404 }
      );
    }

    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
      return NextResponse.json({ erro: 'Senha incorreta' }, { status: 401 });
    }

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email },
      JWT_SECRET,
      {
        expiresIn: '7d'
      }
    );

    return NextResponse.json({
      token,
      user: {
        id: usuario.id,
        name: usuario.nome,
        image: usuario.foto,
        email: usuario.email
      }
    });
  } catch (erro) {
    return NextResponse.json(
      { erro: 'Erro ao realizar login' },
      { status: 500 }
    );
  }
}
