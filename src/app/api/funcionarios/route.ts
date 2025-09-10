/* eslint-disable no-console */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const nome = formData.get('nome') as string;
    const email = formData.get('email') as string;
    const telefone = formData.get('telefone') as string;
    const fotoFile = formData.get('foto') as File | null;

    // Validação básica
    if (!nome || !email || !telefone) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não informados.' },
        { status: 400 }
      );
    }

    // Cria o funcionário com a foto vazia inicialmente (será atualizada depois se houver)
    let funcionario = await prisma.funcionario.create({
      data: {
        nome,
        email,
        telefone,
        foto: '' // Atualizaremos depois se houver arquivo
      }
    });

    // Processa a imagem se existir
    if (fotoFile) {
      const arrayBuffer = await fotoFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Cria diretório /public/uploads se não existir
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });

      // Usa o ID do funcionário como nome do arquivo
      const extension = path.extname(fotoFile.name) || '.jpg';
      const fileName = `${funcionario.id}${extension}`;
      const filePath = path.join(uploadsDir, fileName);
      await fs.writeFile(filePath, buffer);

      const relativePath = `/uploads/${fileName}`;

      // Atualiza o caminho da foto no banco
      funcionario = await prisma.funcionario.update({
        where: { id: funcionario.id },
        data: { foto: relativePath }
      });
    }

    return NextResponse.json(funcionario, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar funcionário:', error);
    return NextResponse.json(
      { error: 'Erro interno ao criar funcionário.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  const funcionarios = await prisma.funcionario.findMany({
    orderBy: {
      nome: 'asc'
    }
  });

  return NextResponse.json(funcionarios);
}
