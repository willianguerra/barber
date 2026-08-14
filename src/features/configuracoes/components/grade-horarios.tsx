'use client';

import { useCallback, useId } from 'react';
import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { DIAS_SEMANA } from '@/lib/dias-semana';

export type IntervaloHorario = {
  diaSemana: number;
  inicio: string;
  fim: string;
};

type Props = {
  intervalos: IntervaloHorario[];
  onChange: (intervalos: IntervaloHorario[]) => void;
  /** Intervalo criado ao ligar um dia que estava fechado. */
  padrao?: { inicio: string; fim: string };
  rotuloFechado?: string;
  disabled?: boolean;
};

const DIAS = [0, 1, 2, 3, 4, 5, 6];

/**
 * Editor de grade semanal com múltiplos intervalos por dia — cobre tanto o
 * horário do estabelecimento quanto o de cada profissional (ex.: 08:00→12:00 e
 * 13:30→18:00 na mesma segunda-feira).
 *
 * Componente controlado: a validação de sobreposição fica no schema Zod, que
 * roda de novo no servidor.
 */
export function GradeHorarios({
  intervalos,
  onChange,
  padrao = { inicio: '09:00', fim: '18:00' },
  rotuloFechado = 'Fechado',
  disabled = false
}: Props) {
  const idBase = useId();

  const porDia = useCallback(
    (dia: number) =>
      intervalos
        .map((intervalo, indice) => ({ intervalo, indice }))
        .filter(({ intervalo }) => intervalo.diaSemana === dia)
        .sort((a, b) => a.intervalo.inicio.localeCompare(b.intervalo.inicio)),
    [intervalos]
  );

  function alternarDia(dia: number, ativo: boolean) {
    if (ativo) {
      onChange([...intervalos, { diaSemana: dia, ...padrao }]);
    } else {
      onChange(intervalos.filter((intervalo) => intervalo.diaSemana !== dia));
    }
  }

  function adicionarIntervalo(dia: number) {
    const doDia = porDia(dia);
    const ultimo = doDia[doDia.length - 1]?.intervalo;
    // Começa o novo bloco depois do último, para não nascer sobreposto.
    const inicio = ultimo?.fim ?? padrao.inicio;

    onChange([
      ...intervalos,
      { diaSemana: dia, inicio, fim: somarHora(inicio, 1) }
    ]);
  }

  function atualizar(indice: number, campo: 'inicio' | 'fim', valor: string) {
    onChange(
      intervalos.map((intervalo, i) =>
        i === indice ? { ...intervalo, [campo]: valor } : intervalo
      )
    );
  }

  function remover(indice: number) {
    onChange(intervalos.filter((_, i) => i !== indice));
  }

  return (
    <div className='divide-border divide-y'>
      {DIAS.map((dia) => {
        const doDia = porDia(dia);
        const aberto = doDia.length > 0;
        const switchId = `${idBase}-dia-${dia}`;

        return (
          <div
            key={dia}
            className='flex flex-col gap-3 py-4 sm:flex-row sm:items-start sm:gap-6'
          >
            <div className='flex min-w-44 items-center gap-3'>
              <Switch
                id={switchId}
                checked={aberto}
                disabled={disabled}
                onCheckedChange={(valor) => alternarDia(dia, valor)}
              />
              <Label
                htmlFor={switchId}
                className={cn(
                  'cursor-pointer font-medium',
                  !aberto && 'text-muted-foreground'
                )}
              >
                {DIAS_SEMANA[dia]}
              </Label>
            </div>

            <div className='flex-1 space-y-2'>
              {!aberto && (
                <p className='text-muted-foreground pt-1.5 text-sm'>
                  {rotuloFechado}
                </p>
              )}

              {doDia.map(({ intervalo, indice }) => (
                <div key={indice} className='flex items-center gap-2'>
                  <Input
                    type='time'
                    className='w-32'
                    disabled={disabled}
                    aria-label={`Início do intervalo — ${DIAS_SEMANA[dia]}`}
                    value={intervalo.inicio}
                    onChange={(evento) =>
                      atualizar(indice, 'inicio', evento.target.value)
                    }
                  />
                  <span className='text-muted-foreground text-sm'>até</span>
                  <Input
                    type='time'
                    className='w-32'
                    disabled={disabled}
                    aria-label={`Fim do intervalo — ${DIAS_SEMANA[dia]}`}
                    value={intervalo.fim}
                    onChange={(evento) =>
                      atualizar(indice, 'fim', evento.target.value)
                    }
                  />

                  <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    disabled={disabled}
                    aria-label={`Remover intervalo de ${DIAS_SEMANA[dia]}`}
                    onClick={() => remover(indice)}
                  >
                    <Trash2 className='size-4' />
                  </Button>
                </div>
              ))}

              {aberto && (
                <Button
                  type='button'
                  variant='ghost'
                  size='sm'
                  disabled={disabled}
                  onClick={() => adicionarIntervalo(dia)}
                >
                  <Plus className='mr-1.5 size-4' />
                  Adicionar intervalo
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function somarHora(hora: string, horas: number) {
  const [h, m] = hora.split(':').map(Number);
  const total = Math.min(h + horas, 23);
  return `${String(total).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
