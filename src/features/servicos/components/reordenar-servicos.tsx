'use client';

import { ReordenarDialog } from '@/components/reordenar-dialog';
import { reordenarServicos } from '@/features/servicos/actions';
import type { ServicoLinha } from '@/features/servicos/queries';

export function ReordenarServicos({ servicos }: { servicos: ServicoLinha[] }) {
  return (
    <ReordenarDialog
      titulo='Ordem dos serviços'
      descricao='Arraste para definir a ordem em que os serviços aparecem para o cliente.'
      itens={servicos.map((servico) => ({
        id: servico.id,
        nome: servico.nome,
        detalhe: servico.categoria?.nome ?? null,
        inativo: !servico.ativo
      }))}
      aoSalvar={(ids) => reordenarServicos({ ids })}
    />
  );
}
