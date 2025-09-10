import type { IEvent } from '@/calendar/interfaces';
import prisma from '@/lib/prisma';
import { NextResponse } from 'next/server';

export async function GET() {
  const agendamentos = await prisma.agendamento.findMany({
    include: {
      usuario: true,
      funcionario: true,
      servico: true
    }
  });

  const events = agendamentos.map((ag) => {
    const start = ag.data;
    const end = new Date(
      new Date(start).getTime() + ag.servico.duracao * 60000
    ); // add duração em ms

    return {
      id: ag.id,
      title: `${ag.servico.nome} - ${ag.usuario.nome}`,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      color: ag.servico.color,
      usuario: {
        id: ag.usuario.id,
        nome: ag.usuario.nome
      },
      funcionario: {
        id: ag.funcionario.id,
        nome: ag.funcionario.nome
      },
      servico: {
        id: ag.servico.id,
        nome: ag.servico.nome,
        color: ag.servico.color,
        duracao: ag.servico.duracao,
        preco: ag.servico.preco.toNumber() // 👈 CONVERSÃO NECESSÁRIA
      }
    } as IEvent;
  });

  return NextResponse.json(events);
}
