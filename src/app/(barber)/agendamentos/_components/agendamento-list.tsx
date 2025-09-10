import { AgendamentoItem } from '@/components/agendamento-item';

type AgendamentosSheetProps = {
  agendamentos: any[];
  title: string;
};

export const AgendamentosSheet = ({
  agendamentos,
  title
}: AgendamentosSheetProps) => {
  return (
    <>
      <h2 className='mt-7 mb-4 text-sm text-gray-400 uppercase sm:text-base'>
        {title}
      </h2>

      <div className='min-w-full space-y-4'>
        {agendamentos.map((agendamento) => (
          <AgendamentoItem key={agendamento.id} agendamento={agendamento} />
        ))}
      </div>
    </>
  );
};
