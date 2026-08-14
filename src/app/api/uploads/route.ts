import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import prisma from '@/lib/prisma';
import { forbiddenResponse, requirePermissao } from '@/lib/auth-guards';
import { logger } from '@/lib/logger';
import {
  cloudinaryConfigurado,
  enviarImagem,
  removerImagem,
  validarImagem
} from '@/lib/upload';

export const runtime = 'nodejs';

/**
 * Upload de foto de serviço ou de profissional.
 *
 * A permissão é resolvida pelo tipo do recurso: quem administra serviços não
 * necessariamente administra a equipe. O `public_id` é o id do registro, então
 * substituir a imagem sobrescreve a anterior em vez de acumular lixo no CDN.
 */
const TIPOS = {
  servico: {
    pasta: 'servicos',
    permissao: 'servico.gerenciar' as const,
    revalidar: '/admin/dashboard/servicos'
  },
  funcionario: {
    pasta: 'funcionarios',
    permissao: 'profissional.gerenciar' as const,
    revalidar: '/admin/dashboard/funcionarios'
  }
} as const;

const corpoSchema = z.object({
  tipo: z.enum(['servico', 'funcionario']),
  id: z.string().uuid()
});

const TAMANHO_MAXIMO = 3 * 1024 * 1024;

async function gravarUrl(
  tipo: 'servico' | 'funcionario',
  id: string,
  url: string | null
) {
  if (tipo === 'servico') {
    await prisma.servico.update({ where: { id }, data: { foto: url } });
  } else {
    await prisma.funcionario.update({ where: { id }, data: { foto: url } });
  }
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const parsed = corpoSchema.safeParse({
      tipo: formData.get('tipo'),
      id: formData.get('id')
    });

    if (!parsed.success) {
      return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
    }

    const { tipo, id } = parsed.data;
    const config = TIPOS[tipo];

    const session = await requirePermissao(config.permissao);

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

    const validacao = validarImagem(formData.get('arquivo'), {
      tamanhoMaximo: TAMANHO_MAXIMO
    });

    if (!validacao.valido) {
      return NextResponse.json({ error: validacao.erro }, { status: 400 });
    }

    const url = await enviarImagem({
      arquivo: validacao.arquivo,
      pasta: config.pasta,
      publicId: id
    });

    await gravarUrl(tipo, id, url);

    revalidatePath(config.revalidar);
    revalidatePath('/', 'layout');

    return NextResponse.json({ url });
  } catch (erro) {
    logger.error('Falha no upload de imagem', { erro });
    return NextResponse.json(
      { error: 'Não foi possível enviar a imagem. Tente novamente.' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = corpoSchema.safeParse({
    tipo: searchParams.get('tipo'),
    id: searchParams.get('id')
  });

  if (!parsed.success) {
    return NextResponse.json({ error: 'Dados inválidos.' }, { status: 400 });
  }

  const { tipo, id } = parsed.data;
  const config = TIPOS[tipo];

  const session = await requirePermissao(config.permissao);

  if (!session) {
    return forbiddenResponse();
  }

  try {
    await gravarUrl(tipo, id, null);
    await removerImagem(config.pasta, id);

    revalidatePath(config.revalidar);
    revalidatePath('/', 'layout');

    return NextResponse.json({ ok: true });
  } catch (erro) {
    logger.error('Falha ao remover imagem', { erro });
    return NextResponse.json(
      { error: 'Não foi possível remover a imagem. Tente novamente.' },
      { status: 500 }
    );
  }
}
