'use client';

import { ReordenarDialog } from '@/components/reordenar-dialog';
import { reordenarFuncionarios } from '@/features/funcionarios/actions';
import type { FuncionarioLinha } from '@/features/funcionarios/queries';

export function ReordenarFuncionarios({
  funcionarios
}: {
  funcionarios: FuncionarioLinha[];
}) {
  return (
    <ReordenarDialog
      titulo='Ordem dos profissionais'
      descricao='Arraste para definir a ordem em que a equipe aparece para o cliente.'
      itens={funcionarios.map((funcionario) => ({
        id: funcionario.id,
        nome: funcionario.nome,
        detalhe: funcionario.cargo,
        inativo: !funcionario.ativo
      }))}
      aoSalvar={(ids) => reordenarFuncionarios({ ids })}
    />
  );
}
