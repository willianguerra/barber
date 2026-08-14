import { redirect } from 'next/navigation';
import type { Metadata } from 'next';

import prisma from '@/lib/prisma';
import { auth } from '@/lib/auth';
import { serializeServico } from '@/lib/client-serializers';
import {
  getConfiguracaoAgendamento,
  getConfiguracaoEmpresa,
  getHorariosFuncionamento
} from '@/lib/configuracao';

import { FuncionarioInfo } from './_components/profissional-info';
import { ServicoItem } from './_components/servico-item';
import { InfoEmpresa } from './_components/info-empresa';

type FuncionarioPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params
}: FuncionarioPageProps): Promise<Metadata> {
  const { id } = await params;

  const funcionario = await prisma.funcionario.findFirst({
    where: { id, ativo: true },
    select: { nome: true, bio: true, cargo: true }
  });

  if (!funcionario) {
    return { title: 'Profissional não encontrado' };
  }

  return {
    title: funcionario.nome,
    description:
      funcionario.bio ??
      `Agende seu horário com ${funcionario.nome}${
        funcionario.cargo ? ` — ${funcionario.cargo}` : ''
      }.`
  };
}

export default async function FuncionarioDetails({
  params
}: FuncionarioPageProps) {
  const { id } = await params;

  const [session, empresa, configAgendamento, horarios] = await Promise.all([
    auth(),
    getConfiguracaoEmpresa(),
    getConfiguracaoAgendamento(),
    getHorariosFuncionamento()
  ]);

  const funcionario = await prisma.funcionario.findFirst({
    where: { id, ativo: true },
    include: {
      servicos: {
        where: { ativo: true },
        orderBy: [{ ordem: 'asc' }, { nome: 'asc' }]
      }
    }
  });

  if (!funcionario) {
    redirect('/');
  }

  // Nota real das avaliações — nada de "5,0 (889 avaliações)" fixo.
  const avaliacoes = configAgendamento.exibirAvaliacoesPublicas
    ? await prisma.avaliacao.aggregate({
        where: { funcionarioId: funcionario.id, publica: true },
        _avg: { nota: true },
        _count: { _all: true }
      })
    : null;

  const funcionarioClient = {
    id: funcionario.id,
    nome: funcionario.nome,
    email: funcionario.email,
    foto: funcionario.foto,
    telefone: funcionario.telefone,
    ativo: funcionario.ativo
  };

  const servicos = funcionario.servicos.map((servico) =>
    serializeServico(servico)
  );

  return (
    <div className='2lg:flex-row mb-20 flex flex-col gap-2 lg:px-32 lg:pt-10'>
      <div className='2lg:flex-[5] xl:flex-7'>
        <FuncionarioInfo
          funcionario={funcionarioClient}
          cargo={funcionario.cargo}
          bio={funcionario.bio}
          avaliacao={
            avaliacoes && avaliacoes._count._all > 0
              ? {
                  media: Number(avaliacoes._avg.nota ?? 0),
                  total: avaliacoes._count._all
                }
              : null
          }
        />

        <div className='flex flex-col gap-6'>
          {servicos.length === 0 ? (
            <p className='text-muted-foreground border-border mx-5 rounded-lg border border-dashed p-6 text-center text-sm'>
              Este profissional ainda não tem serviços disponíveis para
              agendamento.
            </p>
          ) : (
            <div className='flex flex-col gap-4 px-5 lg:grid lg:grid-cols-2 2xl:grid-cols-3'>
              {servicos.map((servico) => (
                <ServicoItem
                  key={servico.id}
                  funcionario={funcionarioClient}
                  servico={servico}
                  isAuth={!!session?.user}
                  exibirPreco={configAgendamento.exibirPreco}
                  exibirDuracao={configAgendamento.exibirDuracao}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className='2lg:flex 2lg:flex-[2] hidden px-5 lg:px-0'>
        <InfoEmpresa empresa={empresa} horarios={horarios} />
      </div>
    </div>
  );
}
