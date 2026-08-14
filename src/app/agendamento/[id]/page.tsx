import type { Metadata } from 'next';
import Image from 'next/image';
import { AlertCircle } from 'lucide-react';

import prisma from '@/lib/prisma';
import {
  getConfiguracaoAgendamento,
  getConfiguracaoEmpresa,
  enderecoCompleto,
  nomeExibicao
} from '@/lib/configuracao';
import {
  ACAO_GERENCIAR,
  MENSAGENS_TOKEN,
  validarTokenAgendamento
} from '@/features/agendamentos/token';
import { GerenciarAgendamento } from '@/features/agendamentos/components/gerenciar-agendamento';
import { Card, CardContent } from '@/components/ui/card';

/**
 * Página do link que o cliente recebe por email/WhatsApp.
 *
 * Sem login: o acesso vem do token na query string, validado contra o hash
 * guardado no banco. Fora do índice de buscadores, porque a URL contém um
 * segredo e um agendamento é dado pessoal.
 */
export const metadata: Metadata = {
  title: 'Seu agendamento',
  robots: { index: false, follow: false }
};

export const dynamic = 'force-dynamic';

function Aviso({ mensagem }: { mensagem: string }) {
  return (
    <Card className='mx-auto w-full max-w-md'>
      <CardContent className='flex flex-col items-center gap-3 p-8 text-center'>
        <AlertCircle className='text-muted-foreground size-10' />
        <p className='text-muted-foreground'>{mensagem}</p>
      </CardContent>
    </Card>
  );
}

export default async function AgendamentoPorLinkPage({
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

  const validacao = await validarTokenAgendamento({
    agendamentoId: id,
    token,
    acao: ACAO_GERENCIAR
  });

  const agendamento = validacao.ok
    ? await prisma.agendamento.findUnique({
        where: { id },
        select: {
          id: true,
          data: true,
          fim: true,
          status: true,
          valor: true,
          duracaoMinutos: true,
          observacao: true,
          servico: { select: { id: true, nome: true } },
          funcionario: { select: { id: true, nome: true, foto: true } },
          usuario: { select: { nome: true } }
        }
      })
    : null;

  const config = await getConfiguracaoAgendamento();
  const endereco = enderecoCompleto(empresa);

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
        {endereco ? (
          <p className='text-muted-foreground text-sm'>{endereco}</p>
        ) : null}
      </header>

      {!validacao.ok ? (
        <Aviso mensagem={MENSAGENS_TOKEN[validacao.motivo]} />
      ) : !agendamento ? (
        <Aviso mensagem='Agendamento não encontrado.' />
      ) : (
        <GerenciarAgendamento
          token={token as string}
          agendamento={{
            id: agendamento.id,
            data: agendamento.data.toISOString(),
            status: agendamento.status,
            valor: Number(agendamento.valor),
            duracaoMinutos: agendamento.duracaoMinutos,
            observacao: agendamento.observacao,
            clienteNome: agendamento.usuario.nome,
            servico: agendamento.servico,
            funcionario: agendamento.funcionario
          }}
          politicas={{
            permitirCancelamento: config.permitirCancelamento,
            antecedenciaCancelaMin: config.antecedenciaCancelaMin,
            permitirReagendamento: config.permitirReagendamento,
            antecedenciaReagendaMin: config.antecedenciaReagendaMin
          }}
          telefoneBarbearia={empresa.whatsapp ?? empresa.telefone}
        />
      )}
    </main>
  );
}
