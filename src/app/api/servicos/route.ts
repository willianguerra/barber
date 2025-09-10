/* eslint-disable no-console */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    const formData = await req.formData();

    const nome = formData.get('nome') as string;
    const duracao = Number(formData.get('duracao'));
    const preco = Number(formData.get('preco'));
    const color = formData.get('color') as string;
    const fotoFile = formData.get('foto') as File | null;

    // Validação básica
    if (!nome || !duracao || !preco || !color) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não informados.' },
        { status: 400 }
      );
    }

    // Cria o serviço com a foto vazia inicialmente (será atualizada depois se houver)
    let servico = await prisma.servico.create({
      data: {
        nome,
        duracao,
        preco,
        color,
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

      // Usa o ID do serviço como nome do arquivo
      const extension = path.extname(fotoFile.name) || '.jpg';
      const fileName = `${servico.id}${extension}`;
      const filePath = path.join(uploadsDir, fileName);
      await fs.writeFile(filePath, buffer);

      const relativePath = `/uploads/${fileName}`;

      // Atualiza o caminho da foto no banco
      servico = await prisma.servico.update({
        where: { id: servico.id },
        data: { foto: relativePath }
      });
    }

    return NextResponse.json(servico, { status: 201 });
  } catch (error) {
    console.error('Erro ao criar serviço:', error);
    return NextResponse.json(
      { error: 'Erro interno ao criar serviço.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  const servicos = await prisma.servico.findMany({
    orderBy: {
      nome: 'asc'
    }
  });

  return NextResponse.json(servicos);
}
