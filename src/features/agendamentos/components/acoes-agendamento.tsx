'use client';

import { useState } from 'react';
import { useSession } from 'next-auth/react';
import { mutate } from 'swr';
import { PagamentoMetodo } from '@prisma/client';
import { BadgeCheck, CheckCircle2, Loader2, UserX, Wallet } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { papelTem } from '@/lib/roles';
import { formatarMoeda, ROTULOS_METODO } from '@/features/overview/types';
import {
  concluirAgendamento,
  confirmarAgendamento,
  marcarFaltaAgendamento,
  registrarPagamento
} from '@/features/agendamentos/acoes-admin';

/**
 * Botões de ciclo de vida do atendimento na agenda administrativa.
 *
 * A visibilidade segue a permissão do papel, mas isso é só conveniência: cada
 * action revalida a permissão no servidor. As transições inválidas também são
 * recusadas lá — aqui apenas evitamos oferecer um botão que já daria erro.
 */

const METODOS: PagamentoMetodo[] = [
  PagamentoMetodo.DINHEIRO,
  PagamentoMetodo.PIX,
  PagamentoMetodo.CARTAO_CREDITO,
  PagamentoMetodo.CARTAO_DEBITO,
  PagamentoMetodo.ONLINE,
  PagamentoMetodo.OUTRO
];

const EM_ABERTO = ['PENDENTE', 'CONFIRMADO'];

export function AcoesAgendamento({
  agendamentoId,
  status,
  valor,
  pagamento,
  aoConcluirAcao
}: {
  agendamentoId: string;
  status: string;
  valor: number;
  pagamento: { status: string; metodo: string | null } | null;
  /** Fecha o diálogo que envolve estes botões. */
  aoConcluirAcao?: () => void;
}) {
  const { data: session } = useSession();
  const role = session?.user?.role;

  const [emAndamento, setEmAndamento] = useState<string | null>(null);
  const [metodo, setMetodo] = useState<PagamentoMetodo>(
    PagamentoMetodo.DINHEIRO
  );

  const podeEditar = papelTem(role, 'agendamento.editar');
  const podeReceber = papelTem(role, 'pagamento.registrar');

  const pago = pagamento?.status === 'PAGO';
  const emAberto = EM_ABERTO.includes(status);

  const executar = async (
    chave: string,
    acao: () => Promise<{ ok: boolean; erro?: string }>,
    sucesso: string
  ) => {
    setEmAndamento(chave);

    try {
      const resultado = await acao();

      if (!resultado.ok) {
        toast.error(resultado.erro ?? 'Não foi possível concluir a ação.', {
          position: 'top-center'
        });
        return;
      }

      toast.success(sucesso, { position: 'top-center' });
      // Revalida a agenda inteira: status e pagamento mudaram.
      await mutate('/api/agendamentos');
      aoConcluirAcao?.();
    } finally {
      setEmAndamento(null);
    }
  };

  if (!podeEditar && !podeReceber) {
    return null;
  }

  const carregando = (chave: string) => emAndamento === chave;

  return (
    <div className='space-y-3 border-t pt-4'>
      {podeEditar && emAberto ? (
        <div className='flex flex-wrap gap-2'>
          {status === 'PENDENTE' ? (
            <Button
              size='sm'
              variant='outline'
              disabled={emAndamento !== null}
              onClick={() =>
                executar(
                  'confirmar',
                  () => confirmarAgendamento(agendamentoId),
                  'Agendamento confirmado.'
                )
              }
            >
              {carregando('confirmar') ? (
                <Loader2 className='mr-2 size-4 animate-spin' />
              ) : (
                <BadgeCheck className='mr-2 size-4' />
              )}
              Confirmar
            </Button>
          ) : null}

          <Button
            size='sm'
            disabled={emAndamento !== null}
            onClick={() =>
              executar(
                'concluir',
                () => concluirAgendamento(agendamentoId),
                'Atendimento concluído.'
              )
            }
          >
            {carregando('concluir') ? (
              <Loader2 className='mr-2 size-4 animate-spin' />
            ) : (
              <CheckCircle2 className='mr-2 size-4' />
            )}
            Concluir
          </Button>

          <Button
            size='sm'
            variant='outline'
            disabled={emAndamento !== null}
            onClick={() =>
              executar(
                'falta',
                () => marcarFaltaAgendamento(agendamentoId),
                'Falta registrada.'
              )
            }
          >
            {carregando('falta') ? (
              <Loader2 className='mr-2 size-4 animate-spin' />
            ) : (
              <UserX className='mr-2 size-4' />
            )}
            Não compareceu
          </Button>
        </div>
      ) : null}

      {podeReceber && status !== 'CANCELADO' ? (
        pago ? (
          <p className='text-muted-foreground flex items-center gap-2 text-sm'>
            <Wallet className='size-4' />
            Pago
            {pagamento?.metodo
              ? ` em ${ROTULOS_METODO[pagamento.metodo] ?? pagamento.metodo}`
              : ''}{' '}
            · {formatarMoeda(valor)}
          </p>
        ) : (
          <div className='flex flex-wrap items-center gap-2'>
            <Select
              value={metodo}
              onValueChange={(valor) => setMetodo(valor as PagamentoMetodo)}
            >
              <SelectTrigger className='w-40'>
                <SelectValue placeholder='Forma de pagamento' />
              </SelectTrigger>
              <SelectContent>
                {METODOS.map((opcao) => (
                  <SelectItem key={opcao} value={opcao}>
                    {ROTULOS_METODO[opcao] ?? opcao}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              size='sm'
              variant='secondary'
              disabled={emAndamento !== null}
              onClick={() =>
                executar(
                  'pagamento',
                  () => registrarPagamento({ agendamentoId, metodo }),
                  'Pagamento registrado.'
                )
              }
            >
              {carregando('pagamento') ? (
                <Loader2 className='mr-2 size-4 animate-spin' />
              ) : (
                <Wallet className='mr-2 size-4' />
              )}
              Receber {formatarMoeda(valor)}
            </Button>
          </div>
        )
      ) : null}
    </div>
  );
}
