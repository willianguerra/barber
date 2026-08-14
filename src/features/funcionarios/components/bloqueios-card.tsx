'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { format, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { CalendarOff, Loader2, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import { criarBloqueio, removerBloqueio } from '../actions';

export type Bloqueio = {
  id: string;
  inicio: string;
  fim: string;
  tipo: string;
  motivo: string | null;
};

const ROTULOS_TIPO: Record<string, string> = {
  HORARIO: 'Horário',
  DIA: 'Dia inteiro',
  PERIODO: 'Período',
  FERIAS: 'Férias'
};

/** Converte um `datetime-local` para ISO sem perder o fuso do navegador. */
function paraData(valor: string) {
  return new Date(valor);
}

export function BloqueiosCard({
  funcionarioId,
  bloqueios
}: {
  funcionarioId: string;
  bloqueios: Bloqueio[];
}) {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [pendente, iniciarTransicao] = useTransition();

  const [tipo, setTipo] = useState('DIA');
  const [inicio, setInicio] = useState('');
  const [fim, setFim] = useState('');
  const [motivo, setMotivo] = useState('');

  function criar() {
    if (!inicio || !fim) {
      toast.error('Informe o início e o fim do bloqueio.');
      return;
    }

    iniciarTransicao(async () => {
      const resultado = await criarBloqueio({
        funcionarioId,
        inicio: paraData(inicio),
        fim: paraData(fim),
        tipo,
        motivo
      });

      if (!resultado.ok) {
        // Ex.: já existem agendamentos dentro do período escolhido.
        toast.error(resultado.erro);
        return;
      }

      toast.success('Bloqueio criado.');
      setAberto(false);
      setInicio('');
      setFim('');
      setMotivo('');
      router.refresh();
    });
  }

  function remover(id: string) {
    iniciarTransicao(async () => {
      const resultado = await removerBloqueio({ id });

      if (!resultado.ok) {
        toast.error(resultado.erro);
        return;
      }

      toast.success('Bloqueio removido.');
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className='flex-row items-start justify-between gap-4 space-y-0'>
        <div>
          <CardTitle>Folgas e férias</CardTitle>
          <CardDescription>
            Períodos bloqueados somem dos horários oferecidos ao cliente.
          </CardDescription>
        </div>

        <Dialog open={aberto} onOpenChange={setAberto}>
          <DialogTrigger asChild>
            <Button variant='outline' size='sm'>
              <Plus className='mr-2 size-4' />
              Bloquear
            </Button>
          </DialogTrigger>

          <DialogContent className='sm:max-w-md'>
            <DialogHeader>
              <DialogTitle>Novo bloqueio</DialogTitle>
              <DialogDescription>
                Não é possível bloquear um período que já tenha agendamentos.
              </DialogDescription>
            </DialogHeader>

            <div className='space-y-4'>
              <div className='space-y-2'>
                <Label htmlFor='tipo-bloqueio'>Tipo</Label>
                <Select value={tipo} onValueChange={setTipo}>
                  <SelectTrigger id='tipo-bloqueio'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(ROTULOS_TIPO).map(([valor, rotulo]) => (
                      <SelectItem key={valor} value={valor}>
                        {rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className='grid gap-4 sm:grid-cols-2'>
                <div className='space-y-2'>
                  <Label htmlFor='inicio-bloqueio'>Início</Label>
                  <Input
                    id='inicio-bloqueio'
                    type='datetime-local'
                    value={inicio}
                    onChange={(evento) => setInicio(evento.target.value)}
                  />
                </div>

                <div className='space-y-2'>
                  <Label htmlFor='fim-bloqueio'>Fim</Label>
                  <Input
                    id='fim-bloqueio'
                    type='datetime-local'
                    value={fim}
                    onChange={(evento) => setFim(evento.target.value)}
                  />
                </div>
              </div>

              <div className='space-y-2'>
                <Label htmlFor='motivo-bloqueio'>Motivo</Label>
                <Input
                  id='motivo-bloqueio'
                  placeholder='Férias, consulta médica…'
                  value={motivo}
                  onChange={(evento) => setMotivo(evento.target.value)}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                type='button'
                variant='ghost'
                onClick={() => setAberto(false)}
                disabled={pendente}
              >
                Cancelar
              </Button>
              <Button type='button' onClick={criar} disabled={pendente}>
                {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
                Bloquear
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent>
        {bloqueios.length === 0 ? (
          <div className='text-muted-foreground flex flex-col items-center gap-2 py-8 text-center text-sm'>
            <CalendarOff className='size-7' aria-hidden />
            Nenhum bloqueio futuro.
          </div>
        ) : (
          <ul className='divide-border divide-y'>
            {bloqueios.map((bloqueio) => (
              <li
                key={bloqueio.id}
                className='flex items-center justify-between gap-3 py-3 text-sm'
              >
                <div className='min-w-0'>
                  <div className='flex items-center gap-2'>
                    <Badge variant='secondary'>
                      {ROTULOS_TIPO[bloqueio.tipo] ?? bloqueio.tipo}
                    </Badge>
                    {bloqueio.motivo && (
                      <span className='truncate'>{bloqueio.motivo}</span>
                    )}
                  </div>
                  <p className='text-muted-foreground mt-0.5 text-xs'>
                    {format(parseISO(bloqueio.inicio), "d MMM 'às' HH:mm", {
                      locale: ptBR
                    })}{' '}
                    —{' '}
                    {format(parseISO(bloqueio.fim), "d MMM 'às' HH:mm", {
                      locale: ptBR
                    })}
                  </p>
                </div>

                <Button
                  variant='ghost'
                  size='icon'
                  aria-label='Remover bloqueio'
                  disabled={pendente}
                  onClick={() => remover(bloqueio.id)}
                >
                  <Trash2 className='size-4' />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
