/* eslint-disable no-console */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { v2 as cloudinary } from 'cloudinary';

// Configuração do Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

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

    // Cria o funcionário com a foto vazia inicialmente
    let funcionario = await prisma.funcionario.create({
      data: {
        nome,
        email,
        telefone,
        foto: '' // será atualizado se houver upload
      }
    });

    // Processa a imagem se existir
    if (fotoFile) {
      const arrayBuffer = await fotoFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadResult = await new Promise<any>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: 'funcionarios', // opcional: organiza em pasta
              public_id: funcionario.id.toString(), // usa o ID como nome
              overwrite: true
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          )
          .end(buffer);
      });

      // Atualiza o caminho da foto no banco (Cloudinary secure_url)
      funcionario = await prisma.funcionario.update({
        where: { id: funcionario.id },
        data: { foto: uploadResult.secure_url }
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
