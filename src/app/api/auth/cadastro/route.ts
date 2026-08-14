import { randomUUID } from 'crypto';
import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { v2 as cloudinary } from 'cloudinary';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import {
  ipDaRequisicao,
  REGRAS,
  respostaRateLimit,
  verificarRateLimit
} from '@/lib/rate-limit';
import { USER_ROLES } from '@/lib/roles';

export const runtime = 'nodejs';

const MAX_IMAGE_SIZE = 700_000;
const ACCEPTED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
]);

const CadastroSchema = z.object({
  nome: z.string().trim().min(2, 'Nome invalido.').max(120),
  email: z.string().trim().email('Email invalido.').toLowerCase(),
  senha: z.string().min(8, 'A senha deve ter no minimo 8 caracteres.'),
  telefone: z.string().trim().min(8, 'Telefone invalido.').max(20).optional()
});

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

function isValidImage(file: FormDataEntryValue | null): file is File {
  return (
    file instanceof File &&
    file.size > 0 &&
    file.size <= MAX_IMAGE_SIZE &&
    ACCEPTED_IMAGE_TYPES.has(file.type)
  );
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

async function uploadUserImage(file: File, publicId: string) {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  return new Promise<{ secure_url: string }>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: 'usuarios',
          public_id: publicId,
          overwrite: true,
          resource_type: 'image'
        },
        (error, result) => {
          if (error || !result?.secure_url) {
            return reject(error ?? new Error('Upload falhou'));
          }

          resolve({ secure_url: result.secure_url });
        }
      )
      .end(buffer);
  });
}

export async function POST(req: Request) {
  // Antes de ler o corpo: cadastro faz upload de imagem e hash bcrypt, então
  // deixar passar para depois seria pagar o custo da tentativa abusiva.
  const limite = await verificarRateLimit(REGRAS.cadastro, ipDaRequisicao(req));

  if (!limite.permitido) {
    return respostaRateLimit(limite);
  }

  try {
    const formData = await req.formData();
    const parsed = CadastroSchema.safeParse({
      nome: formData.get('nome'),
      email: formData.get('email'),
      senha: formData.get('senha'),
      telefone: formData.get('telefone') || undefined
    });

    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? 'Dados invalidos.',
        400
      );
    }

    // A foto é opcional: quem não enviar fica com o avatar padrão.
    const fotoFile = formData.get('foto');
    const temFoto = fotoFile instanceof File && fotoFile.size > 0;

    if (temFoto && !isValidImage(fotoFile)) {
      return jsonError('Envie uma imagem JPG, PNG ou WebP de ate 700KB.', 400);
    }

    const { nome, email, senha, telefone } = parsed.data;

    const existingUser = await prisma.usuario.findFirst({
      where: {
        OR: [
          {
            email: {
              equals: email,
              mode: 'insensitive'
            }
          },
          ...(telefone ? [{ telefone }] : [])
        ]
      },
      select: {
        email: true,
        telefone: true
      }
    });

    if (existingUser?.email?.toLowerCase() === email) {
      return jsonError('Ja existe um usuario com este email.', 409);
    }

    if (telefone && existingUser?.telefone === telefone) {
      return jsonError('Ja existe um usuario com este telefone.', 409);
    }

    const usuarioId = randomUUID();
    const [hashedPassword, uploadResult] = await Promise.all([
      bcrypt.hash(senha, 12),
      temFoto ? uploadUserImage(fotoFile, usuarioId) : Promise.resolve(null)
    ]);

    const usuario = await prisma.usuario.create({
      data: {
        id: usuarioId,
        nome,
        email,
        senha: hashedPassword,
        foto: uploadResult?.secure_url ?? null,
        telefone,
        role: USER_ROLES.CLIENTE
      },
      select: {
        id: true,
        nome: true,
        email: true,
        foto: true,
        telefone: true,
        role: true
      }
    });

    return NextResponse.json(usuario, { status: 201 });
  } catch {
    return jsonError('Erro interno ao criar usuario.', 500);
  }
}
