'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';

import { GradeHorarios, type IntervaloHorario } from './grade-horarios';
import { salvarHorariosFuncionamento } from '../actions';

export function HorariosForm({
  intervalosIniciais
}: {
  intervalosIniciais: IntervaloHorario[];
}) {
  const [intervalos, setIntervalos] =
    useState<IntervaloHorario[]>(intervalosIniciais);
  const [pendente, iniciarTransicao] = useTransition();

  function salvar() {
    iniciarTransicao(async () => {
      const resultado = await salvarHorariosFuncionamento({ intervalos });

      if (resultado.ok) {
        toast.success('Horários de funcionamento salvos.');
        return;
      }

      toast.error(resultado.erro);
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Horário de funcionamento</CardTitle>
        <CardDescription>
          Define a janela em que a barbearia aceita agendamentos. Cada
          profissional pode ter um horário mais restrito que este, nunca mais
          amplo.
        </CardDescription>
      </CardHeader>
      <CardContent className='space-y-4'>
        <GradeHorarios
          intervalos={intervalos}
          onChange={setIntervalos}
          disabled={pendente}
        />

        {intervalos.length === 0 && (
          <p className='text-muted-foreground border-border rounded-lg border border-dashed p-4 text-sm'>
            Nenhum dia aberto. Enquanto a grade estiver vazia, a página pública
            não oferece nenhum horário.
          </p>
        )}

        <div className='flex justify-end'>
          <Button type='button' onClick={salvar} disabled={pendente}>
            {pendente && <Loader2 className='mr-2 size-4 animate-spin' />}
            Salvar horários
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
