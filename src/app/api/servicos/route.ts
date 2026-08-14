import { NextResponse } from 'next/server';

import prisma from '@/lib/prisma';
import { serializeServico } from '@/lib/client-serializers';

/**
 * Serviços ativos, consumidos pela agenda administrativa.
 *
 * O `POST` que existia aqui foi removido: o cadastro passou para a server
 * action `criarServico`, que valida categoria, intervalo e profissionais
 * habilitados. Manter os dois caminhos significaria uma rota gravando serviços
 * sem passar por essas regras.
 */
export async function GET() {
  const servicos = await prisma.servico.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
  });

  return NextResponse.json(
    servicos.map((servico) => serializeServico(servico))
  );
}
