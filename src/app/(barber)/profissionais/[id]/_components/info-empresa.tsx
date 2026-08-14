import Image from 'next/image';
import Link from 'next/link';
import { Instagram, MapPin, Phone } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import CopyButton from '@/components/copy-button';
import {
  enderecoCompleto,
  nomeExibicao,
  type EmpresaConfig
} from '@/lib/configuracao';
import { DIAS_SEMANA } from '@/lib/dias-semana';

type IntervaloDia = { diaSemana: number; inicio: string; fim: string };

/**
 * Bloco lateral da página pública. Tudo aqui vem de Configurações → Empresa e
 * Configurações → Horários — nenhum telefone, endereço ou horário fixo no
 * código.
 */
export function InfoEmpresa({
  empresa,
  horarios
}: {
  empresa: EmpresaConfig;
  horarios: IntervaloDia[];
}) {
  const nome = nomeExibicao(empresa);
  const endereco = enderecoCompleto(empresa);
  const telefones = [empresa.telefone, empresa.whatsapp].filter(
    (valor): valor is string => Boolean(valor)
  );

  const porDia = Array.from({ length: 7 }, (_, dia) =>
    horarios
      .filter((horario) => horario.diaSemana === dia)
      .sort((a, b) => a.inicio.localeCompare(b.inicio))
  );

  return (
    <Card className='h-full w-full rounded-xl border-transparent'>
      <CardContent className='flex flex-col gap-6 p-3'>
        {empresa.banner && (
          <div className='relative h-40 w-full overflow-hidden rounded-xl'>
            <Image
              fill
              src={empresa.banner}
              alt={nome}
              className='object-cover'
            />
          </div>
        )}

        {empresa.descricao && (
          <div className='space-y-2'>
            <h2 className='text-lg font-bold tracking-tight uppercase'>
              Sobre nós
            </h2>
            <p className='text-muted-foreground text-justify leading-relaxed'>
              {empresa.descricao}
            </p>
          </div>
        )}

        {endereco && (
          <div className='space-y-2'>
            <h3 className='flex items-center gap-2 font-semibold'>
              <MapPin className='size-4' aria-hidden />
              Endereço
            </h3>
            <p className='text-muted-foreground text-sm'>{endereco}</p>
          </div>
        )}

        {telefones.length > 0 && (
          <div className='border-secondary space-y-3 border-y py-5'>
            {telefones.map((telefone) => (
              <div
                key={telefone}
                className='flex items-center justify-between gap-2'
              >
                <span className='flex items-center gap-2 text-sm'>
                  <Phone className='size-4' aria-hidden />
                  {telefone}
                </span>

                <Button variant='secondary' size='sm' asChild>
                  <CopyButton textToCopy={telefone}>Copiar</CopyButton>
                </Button>
              </div>
            ))}
          </div>
        )}

        {horarios.length > 0 && (
          <div className='border-secondary space-y-2 border-b pb-5'>
            <h3 className='font-semibold'>Horário de funcionamento</h3>
            {porDia.map((intervalos, dia) => (
              <div key={dia} className='flex justify-between gap-3 text-sm'>
                <span className='text-muted-foreground'>
                  {DIAS_SEMANA[dia]}
                </span>
                <span className='text-right'>
                  {intervalos.length === 0
                    ? 'Fechado'
                    : intervalos
                        .map((i) => `${i.inicio} - ${i.fim}`)
                        .join(' · ')}
                </span>
              </div>
            ))}
          </div>
        )}

        {(empresa.instagram || empresa.site) && (
          <div className='flex flex-wrap gap-2'>
            {empresa.instagram && (
              <Button variant='outline' size='sm' asChild>
                <Link
                  href={`https://instagram.com/${empresa.instagram.replace(/^@/, '')}`}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  <Instagram className='mr-2 size-4' />
                  {empresa.instagram}
                </Link>
              </Button>
            )}

            {empresa.site && (
              <Button variant='outline' size='sm' asChild>
                <Link
                  href={empresa.site}
                  target='_blank'
                  rel='noopener noreferrer'
                >
                  Site
                </Link>
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
