import type { Metadata } from 'next';
import { CalendarX } from 'lucide-react';

import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { listarCatalogoPublico } from '@/features/agendamentos/queries-publicas';
import { FluxoAgendamento } from '@/features/agendamentos/components/fluxo-agendamento';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Agendar',
  description: 'Escolha o serviço, o profissional e o melhor horário.'
};

export default async function AgendarPage() {
  const [servicos, config] = await Promise.all([
    listarCatalogoPublico(),
    getConfiguracaoAgendamento()
  ]);

  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8'>
      {servicos.length === 0 ? (
        <Card>
          <CardContent className='flex flex-col items-center gap-3 p-10 text-center'>
            <CalendarX className='text-muted-foreground size-10' />
            <p className='font-medium'>Nenhum serviço disponível</p>
            <p className='text-muted-foreground max-w-sm text-sm'>
              Ainda não há serviços com profissionais habilitados. Entre em
              contato com a barbearia.
            </p>
          </CardContent>
        </Card>
      ) : (
        <FluxoAgendamento
          servicos={servicos}
          config={{
            permitirEscolherProfissional: config.permitirEscolherProfissional,
            permitirQualquerProfissional: config.permitirQualquerProfissional,
            permitirAgendamentoSemLogin: config.permitirAgendamentoSemLogin,
            exibirPreco: config.exibirPreco,
            exibirDuracao: config.exibirDuracao,
            mensagemPosConfirmacao: config.mensagemPosConfirmacao
          }}
        />
      )}
    </div>
  );
}
