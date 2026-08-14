import type { Metadata } from 'next';
import Image from 'next/image';
import { AlertCircle } from 'lucide-react';

import prisma from '@/lib/prisma';
import { getConfiguracaoEmpresa, nomeExibicao } from '@/lib/configuracao';
import {
  ACAO_AVALIAR,
  MENSAGENS_TOKEN,
  validarTokenAgendamento
} from '@/features/agendamentos/token';
import { FormularioAvaliacao } from '@/features/agendamentos/components/formulario-avaliacao';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Avaliar atendimento',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

function Aviso({ mensagem }: { mensagem: string }) {
  return (
    <Card className='w-full max-w-md'>
      <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
        <AlertCircle className='text-muted-foreground size-10' />
        <p className='text-muted-foreground'>{mensagem}</p>
      </CardContent>
    </Card>
  );
}

export default async function AvaliarPage({
  params,
  searchParams
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const [{ id }, { token }, empresa] = await Promise.all([
    params,
    searchParams,
    getConfiguracaoEmpresa()
  ]);

  // `usoUnico` já recusa o link depois do envio — é assim que a página passa a
  // mostrar "já avaliado" em vez do formulário.
  const validacao = await validarTokenAgendamento({
    agendamentoId: id,
    token,
    acao: ACAO_AVALIAR,
    usoUnico: true
  });

  const agendamento = validacao.ok
    ? await prisma.agendamento.findUnique({
        where: { id },
        select: {
          id: true,
          status: true,
          servico: { select: { nome: true } },
          funcionario: { select: { nome: true } },
          avaliacao: { select: { id: true } }
        }
      })
    : null;

  function conteudo() {
    if (!validacao.ok) {
      return (
        <Aviso
          mensagem={
            validacao.motivo === 'usado'
              ? 'Este atendimento já foi avaliado. Obrigado!'
              : MENSAGENS_TOKEN[validacao.motivo]
          }
        />
      );
    }

    if (!agendamento) {
      return <Aviso mensagem='Agendamento não encontrado.' />;
    }

    if (agendamento.avaliacao) {
      return <Aviso mensagem='Este atendimento já foi avaliado. Obrigado!' />;
    }

    if (agendamento.status !== 'CONCLUIDO') {
      return (
        <Aviso mensagem='A avaliação fica disponível depois que o atendimento é concluído.' />
      );
    }

    return (
      <FormularioAvaliacao
        agendamentoId={agendamento.id}
        token={token as string}
        servico={agendamento.servico.nome}
        profissional={agendamento.funcionario.nome}
      />
    );
  }

  return (
    <main className='bg-background flex min-h-screen flex-col items-center px-4 py-10'>
      <header className='mb-8 flex flex-col items-center gap-3 text-center'>
        {empresa.logo ? (
          <Image
            src={empresa.logo}
            alt={nomeExibicao(empresa)}
            width={160}
            height={64}
            className='h-16 w-auto object-contain'
          />
        ) : (
          <h1 className='text-2xl font-bold'>{nomeExibicao(empresa)}</h1>
        )}
      </header>

      {conteudo()}
    </main>
  );
}
