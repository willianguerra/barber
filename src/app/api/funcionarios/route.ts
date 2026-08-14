import { NextResponse } from 'next/server';

import prisma from '@/lib/prisma';

/**
 * Profissionais ativos, consumidos pela agenda administrativa.
 *
 * O `POST` que existia aqui foi removido em favor da server action
 * `criarFuncionario`. Além de não validar cargo, cor e comissão, ele vinculava
 * **todos** os serviços ativos ao novo profissional automaticamente — o que
 * fazia alguém recém-cadastrado aparecer oferecendo serviços que não executa.
 */
export async function GET() {
  const funcionarios = await prisma.funcionario.findMany({
    where: { ativo: true },
    orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
  });

  return NextResponse.json(funcionarios);
}
