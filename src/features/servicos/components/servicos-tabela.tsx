'use client';

import { useTransition } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { ImageIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { tailwindColors } from '@/calendar/types';
import { formatarMoeda } from '@/features/overview/types';

import { ServicoFormDialog } from './servico-form-dialog';
import { alternarServicoAtivo } from '../actions';
import type { ServicoLinha } from '../queries';
import { Button } from '@/components/ui/button';

export function ServicosTabela({
  servicos,
  categorias,
  profissionais
}: {
  servicos: ServicoLinha[];
  categorias: { id: string; nome: string }[];
  profissionais: { id: string; nome: string }[];
}) {
  const router = useRouter();
  const [pendente, iniciarTransicao] = useTransition();

  function alternar(id: string, ativo: boolean) {
    iniciarTransicao(async () => {
      const resultado = await alternarServicoAtivo({ id, ativo });

      if (!resultado.ok) {
        // Ex.: tentar desativar um serviço com agendamentos futuros.
        toast.error(resultado.erro);
        return;
      }

      toast.success(ativo ? 'Serviço ativado.' : 'Serviço desativado.');
      router.refresh();
    });
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-3xl border-collapse text-sm'>
        <thead>
          <tr className='border-border text-muted-foreground border-b text-left'>
            <th className='px-4 py-3 font-medium'>Serviço</th>
            <th className='px-4 py-3 font-medium'>Categoria</th>
            <th className='px-4 py-3 font-medium'>Duração</th>
            <th className='px-4 py-3 text-right font-medium'>Preço</th>
            <th className='px-4 py-3 font-medium'>Profissionais</th>
            <th className='px-4 py-3 text-center font-medium'>Realizados</th>
            <th className='px-4 py-3 text-center font-medium'>Ativo</th>
            <th className='px-4 py-3' />
          </tr>
        </thead>
        <tbody className='divide-border divide-y'>
          {servicos.map((servico) => (
            <tr
              key={servico.id}
              className={
                servico.ativo
                  ? 'hover:bg-muted/40 transition-colors'
                  : 'text-muted-foreground hover:bg-muted/40 transition-colors'
              }
            >
              <td className='px-4 py-3'>
                <div className='flex items-center gap-3'>
                  <span
                    aria-hidden
                    className='size-3 shrink-0 rounded-full'
                    style={{
                      backgroundColor:
                        tailwindColors[servico.color] ?? '#6B7280'
                    }}
                  />
                  {/* `foto` pode ser nula; a coluna antiga passava null direto
                      para o <Image> e quebrava a linha inteira. */}
                  <div className='bg-muted relative size-10 shrink-0 overflow-hidden rounded-md'>
                    {servico.foto ? (
                      <Image
                        src={servico.foto}
                        alt=''
                        fill
                        sizes='40px'
                        className='object-cover'
                      />
                    ) : (
                      <span className='text-muted-foreground flex h-full w-full items-center justify-center'>
                        <ImageIcon className='size-4' aria-hidden />
                      </span>
                    )}
                  </div>
                  <div className='min-w-0'>
                    <p className='text-foreground font-medium'>
                      {servico.nome}
                    </p>
                    {servico.descricao && (
                      <p className='text-muted-foreground line-clamp-1 text-xs'>
                        {servico.descricao}
                      </p>
                    )}
                  </div>
                </div>
              </td>
              <td className='px-4 py-3'>
                {servico.categoria ? (
                  <Badge variant='secondary'>{servico.categoria.nome}</Badge>
                ) : (
                  <span className='text-muted-foreground'>—</span>
                )}
              </td>
              <td className='px-4 py-3 whitespace-nowrap'>
                {servico.duracao} min
                {servico.intervaloApos > 0 && (
                  <span className='text-muted-foreground text-xs'>
                    {' '}
                    + {servico.intervaloApos}
                  </span>
                )}
              </td>
              <td className='px-4 py-3 text-right tabular-nums'>
                {formatarMoeda(servico.preco)}
              </td>
              <td className='px-4 py-3'>
                {servico.funcionarios.length === 0 ? (
                  <span className='text-destructive text-xs'>
                    Nenhum — não pode ser agendado
                  </span>
                ) : (
                  <span className='text-muted-foreground text-xs'>
                    {servico.funcionarios.map((f) => f.nome).join(', ')}
                  </span>
                )}
              </td>
              <td className='px-4 py-3 text-center tabular-nums'>
                {servico.realizados}
              </td>
              <td className='px-4 py-3 text-center'>
                <Switch
                  aria-label={`Ativar ${servico.nome}`}
                  checked={servico.ativo}
                  disabled={pendente}
                  onCheckedChange={(valor) => alternar(servico.id, valor)}
                />
              </td>
              <td className='px-4 py-3 text-right'>
                <ServicoFormDialog
                  servicoId={servico.id}
                  fotoAtual={servico.foto}
                  categorias={categorias}
                  profissionais={profissionais}
                  gatilho={
                    <Button variant='ghost' size='sm'>
                      Editar
                    </Button>
                  }
                  valoresIniciais={{
                    nome: servico.nome,
                    descricao: servico.descricao ?? '',
                    categoriaId: servico.categoria?.id ?? '',
                    duracao: servico.duracao,
                    intervaloApos: servico.intervaloApos,
                    preco: servico.preco,
                    color: servico.color as never,
                    ativo: servico.ativo,
                    funcionarioIds: servico.funcionarios.map((f) => f.id)
                  }}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
