/* eslint-disable no-console */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { v2 as cloudinary } from 'cloudinary';
import { forbiddenResponse, requireAdminSession } from '@/lib/auth-guards';
import { serializeServico } from '@/lib/client-serializers';

// Configuração do Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export async function POST(req: Request) {
  try {
    const session = await requireAdminSession();

    if (!session) {
      return forbiddenResponse();
    }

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

    // Cria o serviço com a foto vazia inicialmente
    let servico = await prisma.servico.create({
      data: {
        nome,
        duracao,
        preco,
        color,
        foto: '' // Atualizaremos depois se houver upload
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
              folder: 'servicos', // opcional: organiza em pasta
              public_id: servico.id.toString(), // usa o ID do serviço como nome
              overwrite: true
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          )
          .end(buffer);
      });

      // Atualiza o caminho da foto no banco (URL do Cloudinary)
      servico = await prisma.servico.update({
        where: { id: servico.id },
        data: { foto: uploadResult.secure_url }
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
    where: {
      ativo: true
    },
    orderBy: {
      nome: 'asc'
    }
  });

  return NextResponse.json(
    servicos.map((servico) => serializeServico(servico))
  );
}
