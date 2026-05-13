/* eslint-disable no-console */
import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import { v2 as cloudinary } from 'cloudinary';
import { forbiddenResponse, requireAdminSession } from '@/lib/auth-guards';

export const runtime = 'nodejs'; // garante suporte ao File e Buffer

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
    const email = formData.get('email') as string;
    const telefone = formData.get('telefone') as string;
    const fotoFile = formData.get('foto') as File | null;

    if (!nome || !email || !telefone) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não informados.' },
        { status: 400 }
      );
    }

    const servicos = await prisma.servico.findMany({
      where: {
        ativo: true
      },
      select: { id: true }
    });

    let funcionario = await prisma.funcionario.create({
      data: {
        nome,
        email,
        telefone,
        foto: '', // temporário
        servicos: { connect: servicos }
      }
    });

    if (fotoFile) {
      const arrayBuffer = await fotoFile.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadResult = await new Promise<{ secure_url: string }>(
        (resolve, reject) => {
          cloudinary.uploader
            .upload_stream(
              {
                folder: 'funcionarios',
                public_id: funcionario.id,
                overwrite: true
              },
              (error, result) => {
                if (error || !result?.secure_url) {
                  return reject(error ?? new Error('Upload falhou'));
                }
                resolve(result as { secure_url: string });
              }
            )
            .end(buffer);
        }
      );

      funcionario = await prisma.funcionario.update({
        where: { id: funcionario.id },
        data: { foto: uploadResult.secure_url }
      });
    }

    return NextResponse.json(funcionario, { status: 201 });
  } catch (error) {
    console.error(
      'Erro ao criar funcionário:',
      error instanceof Error ? error.message : error
    );
    return NextResponse.json(
      { error: 'Erro interno ao criar funcionário.' },
      { status: 500 }
    );
  }
}

export async function GET() {
  const funcionarios = await prisma.funcionario.findMany({
    where: {
      ativo: true
    },
    orderBy: { nome: 'asc' }
  });
  return NextResponse.json(funcionarios);
}
