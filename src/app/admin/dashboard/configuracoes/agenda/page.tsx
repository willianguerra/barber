import type { Metadata } from 'next';

import { getConfiguracaoAgendamento } from '@/lib/configuracao';
import { AgendaConfigForm } from '@/features/configuracoes/components/agenda-config-form';

export const metadata: Metadata = {
  title: 'Agenda'
};

export default async function AgendaConfigPage() {
  const config = await getConfiguracaoAgendamento();

  return (
    <AgendaConfigForm
      valores={{
        intervaloSlotsMinutos: config.intervaloSlotsMinutos,
        antecedenciaMinimaMin: config.antecedenciaMinimaMin,
        janelaMaximaDias: config.janelaMaximaDias,
        permitirCancelamento: config.permitirCancelamento,
        antecedenciaCancelaMin: config.antecedenciaCancelaMin,
        permitirReagendamento: config.permitirReagendamento,
        antecedenciaReagendaMin: config.antecedenciaReagendaMin,
        confirmacaoAutomatica: config.confirmacaoAutomatica,
        permitirEscolherProfissional: config.permitirEscolherProfissional,
        permitirQualquerProfissional: config.permitirQualquerProfissional,
        permitirAgendamentoSemLogin: config.permitirAgendamentoSemLogin,
        exibirPreco: config.exibirPreco,
        exibirDuracao: config.exibirDuracao,
        exibirAvaliacoesPublicas: config.exibirAvaliacoesPublicas,
        mensagemPosConfirmacao: config.mensagemPosConfirmacao ?? ''
      }}
    />
  );
}
