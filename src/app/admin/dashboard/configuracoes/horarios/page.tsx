import type { Metadata } from 'next';

import { getHorariosFuncionamento } from '@/lib/configuracao';
import { HorariosForm } from '@/features/configuracoes/components/horarios-form';

export const metadata: Metadata = {
  title: 'Horários'
};

export default async function HorariosPage() {
  const horarios = await getHorariosFuncionamento();

  return (
    <HorariosForm
      intervalosIniciais={horarios.map((horario) => ({
        diaSemana: horario.diaSemana,
        inicio: horario.inicio,
        fim: horario.fim
      }))}
    />
  );
}
