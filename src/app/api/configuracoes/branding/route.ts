import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { forbiddenResponse, requirePermissao } from '@/lib/auth-guards';
import { SINGLETON_ID } from '@/lib/configuracao';
import { registrarAuditoria } from '@/lib/audit';
import { logger } from '@/lib/logger';
import {
  cloudinaryConfigurado,
  enviarImagem,
  removerImagem,
  validarImagem
} from '@/lib/upload';

export const runtime = 'nodejs';

/** Campos de imagem da identidade visual e os limites de cada um. */
const CAMPOS = {
  logo: { pasta: 'branding', tamanhoMaximo: 2 * 1024 * 1024 },
  logoCompacta: { pasta: 'branding', tamanhoMaximo: 1 * 1024 * 1024 },
  favicon: { pasta: 'branding', tamanhoMaximo: 512 * 1024 },
  banner: { pasta: 'branding', tamanhoMaximo: 4 * 1024 * 1024 },
  imagemPublica: { pasta: 'branding', tamanhoMaximo: 4 * 1024 * 1024 }
} as const;

const campoSchema = z.enum([
  'logo',
  'logoCompacta',
  'favicon',
  'banner',
  'imagemPublica'
]);

export async function POST(req: Request) {
  const session = await requirePermissao('configuracao.gerenciar');

  if (!session) {
    return forbiddenResponse();
  }

  if (!cloudinaryConfigurado()) {
    return NextResponse.json(
      {
        error:
          'Upload de imagens não configurado. Defina as variáveis CLOUDINARY_* no ambiente.'
      },
      { status: 503 }
    );
  }

  try {
    const formData = await req.formData();
    const campoParsed = campoSchema.safeParse(formData.get('campo'));

    if (!campoParsed.success) {
      return NextResponse.json({ error: 'Campo inválido.' }, { status: 400 });
    }

    const campo = campoParsed.data;
    const { pasta, tamanhoMaximo } = CAMPOS[campo];
    const validacao = validarImagem(formData.get('arquivo'), { tamanhoMaximo });

    if (!validacao.valido) {
      return NextResponse.json({ error: validacao.erro }, { status: 400 });
    }

    const url = await enviarImagem({
      arquivo: validacao.arquivo,
      pasta,
      publicId: campo
    });

    await prisma.configuracaoEmpresa.upsert({
      where: { id: SINGLETON_ID },
      update: { [campo]: url },
      create: { id: SINGLETON_ID, [campo]: url }
    });

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoEmpresa',
      entidadeId: SINGLETON_ID,
      detalhes: { campo }
    });

    revalidatePath('/', 'layout');

    return NextResponse.json({ url });
  } catch (erro) {
    logger.error('Falha ao enviar imagem de identidade visual', {
      userId: session.user.id,
      erro
    });
    return NextResponse.json(
      { error: 'Não foi possível enviar a imagem. Tente novamente.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const session = await requirePermissao('configuracao.gerenciar');

  if (!session) {
    return forbiddenResponse();
  }

  const { searchParams } = new URL(req.url);
  const campoParsed = campoSchema.safeParse(searchParams.get('campo'));

  if (!campoParsed.success) {
    return NextResponse.json({ error: 'Campo inválido.' }, { status: 400 });
  }

  const campo = campoParsed.data;

  try {
    await prisma.configuracaoEmpresa.upsert({
      where: { id: SINGLETON_ID },
      update: { [campo]: null },
      create: { id: SINGLETON_ID }
    });

    await removerImagem(CAMPOS[campo].pasta, campo);

    await registrarAuditoria({
      usuarioId: session.user.id,
      acao: 'configuracao.atualizada',
      entidade: 'ConfiguracaoEmpresa',
      entidadeId: SINGLETON_ID,
      detalhes: { campo, removido: true }
    });

    revalidatePath('/', 'layout');

    return NextResponse.json({ ok: true });
  } catch (erro) {
    logger.error('Falha ao remover imagem de identidade visual', {
      userId: session.user.id,
      erro
    });
    return NextResponse.json(
      { error: 'Não foi possível remover a imagem. Tente novamente.' },
      { status: 500 }
    );
  }
}
