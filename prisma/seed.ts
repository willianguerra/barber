import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Criando usuários
  const usuario1 = await prisma.usuario.create({
    data: {
      nome: 'João Silva',
      email: 'joao@email.com',
      senha: 'senha123',
      foto: '/uploads/not-picture.png',
      telefone: '11987654321'
    }
  });

  const usuario2 = await prisma.usuario.create({
    data: {
      nome: 'Maria Oliveira',
      email: 'maria@email.com',
      senha: 'senha456',
      foto: '/uploads/not-picture.png',
      telefone: '11976543210'
    }
  });

  // Criando funcionários
  const funcionario1 = await prisma.funcionario.create({
    data: {
      nome: 'Carlos Mendes',
      email: 'carlos@email.com',
      foto: 'https://static.wixstatic.com/media/4c82981e961041ae9b1a50b5895e47ae.jpg/v1/fill/w_640,h_760,al_t,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/4c82981e961041ae9b1a50b5895e47ae.jpg',
      telefone: '11999999999'
    }
  });

  const funcionario2 = await prisma.funcionario.create({
    data: {
      nome: 'Felipe Santos',
      email: 'felipe@email.com',
      foto: 'https://img.freepik.com/fotos-gratis/barbeiro-fazendo-a-barba-e-contornando-a-barba-de-um-cliente_23-2148985730.jpg',
      telefone: '11988888888'
    }
  });

  // Criando serviços
  const servico1 = await prisma.servico.create({
    data: {
      nome: 'Corte Masculino',
      color: 'blue',
      duracao: 30,
      preco: 40.0,
      foto: 'https://utfs.io/f/0ddfbd26-a424-43a0-aaf3-c3f1dc6be6d1-1kgxo7.png',
      funcionarios: {
        connect: [{ id: funcionario1.id }, { id: funcionario2.id }]
      }
    }
  });

  const servico2 = await prisma.servico.create({
    data: {
      nome: 'Barba Completa',
      duracao: 20,
      color: 'green',
      preco: 25.0,
      foto: 'https://utfs.io/f/e6bdffb6-24a9-455b-aba3-903c2c2b5bde-1jo6tu.png',
      funcionarios: {
        connect: [{ id: funcionario2.id }]
      }
    }
  });

  // Criando disponibilidades
  await prisma.disponibilidade.createMany({
    data: [
      {
        funcionarioId: funcionario1.id,
        diaSemana: 1,
        inicio: '09:00',
        fim: '18:00'
      },
      {
        funcionarioId: funcionario2.id,
        diaSemana: 3,
        inicio: '10:00',
        fim: '19:00'
      }
    ]
  });

  // Criando agendamentos
  const agendamento1 = await prisma.agendamento.create({
    data: {
      usuarioId: usuario1.id,
      funcionarioId: funcionario1.id,
      servicoId: servico1.id,
      data: new Date('2024-03-10T14:00:00Z'),
      status: 'CONFIRMADO'
    }
  });

  const agendamento2 = await prisma.agendamento.create({
    data: {
      usuarioId: usuario2.id,
      funcionarioId: funcionario2.id,
      servicoId: servico2.id,
      data: new Date('2024-03-11T15:30:00Z'),
      status: 'PENDENTE'
    }
  });

  // Criando pagamentos
  await prisma.pagamento.createMany({
    data: [
      {
        agendamentoId: agendamento1.id,
        valor: 40.0,
        status: 'PAGO'
      },
      {
        agendamentoId: agendamento2.id,
        valor: 25.0,
        status: 'PENDENTE'
      }
    ]
  });

  // Criando avaliações
  await prisma.avaliacao.createMany({
    data: [
      {
        usuarioId: usuario1.id,
        funcionarioId: funcionario1.id,
        nota: 5,
        comentario: 'Ótimo corte, muito atencioso!'
      },
      {
        usuarioId: usuario2.id,
        funcionarioId: funcionario2.id,
        nota: 4,
        comentario: 'Bom serviço, mas poderia ser mais rápido.'
      }
    ]
  });
}

main()
  .catch((e) => {
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
