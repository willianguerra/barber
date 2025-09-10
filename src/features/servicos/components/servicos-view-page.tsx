import { notFound } from 'next/navigation';
import ServicoForm from './servicos-form';
import { BuscarServico } from '../actions/get-servicos';
import type { TEventColor } from '@/calendar/types';

type TServicoViewPageProps = {
  servicosId: string;
};

export default async function ServicoViewPage({
  servicosId
}: TServicoViewPageProps) {
  let servico = null;
  let pageTitle = 'Criar novo serviço';

  if (servicosId !== 'new') {
    const data = await BuscarServico(servicosId);
    servico = data;
    if (!servico) {
      notFound();
    }
    pageTitle = `Edição do Serviço: ${servico.nome}`;
  }

  const initialData = servico
    ? {
        id: servico.id,
        nome: servico.nome,
        duracao: servico.duracao,
        preco: Number(servico.preco), // <--- Aqui converte Decimal para number
        foto: servico.foto,
        criadoEm: servico.criadoEm.toISOString(),
        atualizadoEm: servico.atualizadoEm.toISOString(),
        color: (servico.color as TEventColor) || 'blue'
      }
    : null;

  return <ServicoForm initialData={initialData} pageTitle={pageTitle} />;
}
