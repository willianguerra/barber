'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Info, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  GradeHorarios,
  type IntervaloHorario
} from '@/features/configuracoes/components/grade-horarios';

import { salvarJornada } from '../actions';

export function JornadaForm({
  funcionarioId,
  jornadaInicial
}: {
  funcionarioId: string;
  jornadaInicial: IntervaloHorario[];
}) {
  const [intervalos, setIntervalos] =
    useState<IntervaloHorario[]>(jornadaInicial);
  const [pendente, iniciarTransicao] = useTransition();

  function salvar() {
    iniciarTransicao(async () => {
      const resultado = await salvarJornada({ funcionarioId, intervalos });

      if (resultado.ok) {
        toast.success('Jornada salva.');
        return;
      }

      toast.error(resultado.erro);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Jornada de trabalho</CardTitle>
        <CardDescription>
          Dias e horários em que este profissional atende. Pode ter mais de um
          intervalo por dia — útil para o almoço.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        {intervalos.length === 0 && (
          <div className='border-border bg-muted/30 flex gap-3 rounded-lg border border-dashed p-4 text-sm'>
            <Info className='text-muted-foreground mt-0.5 size-4 shrink-0' />
            <p className='text-muted-foreground'>
              Sem jornada própria, este profissional herda o horário de
              funcionamento da barbearia. Defina uma jornada se ele atende em
              horário mais restrito.
            </p>
          </div>
        )}

        <GradeHorarios
          intervalos={intervalos}
          onChange={setIntervalos}
          disabled={pendente}
          rotuloFechado='Não atende'
        />

        <div className='flex justify-end'>
          <Button type='button' onClick={salvar} disabled={pendente}>
            {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
            Salvar jornada
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
