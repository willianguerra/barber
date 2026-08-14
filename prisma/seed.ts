import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const SINGLETON_ID = 'singleton';

/**
 * Seed idempotente: pode rodar quantas vezes for preciso.
 *
 * Cria o administrador inicial e a configuração mínima para o sistema já
 * receber agendamentos — sem isso, uma instalação nova não oferece nenhum
 * horário, porque o motor de disponibilidade parte do expediente cadastrado.
 *
 * Nenhuma senha vive no código: as credenciais vêm do ambiente.
 */
async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD antes de rodar o seed.'
    );
  }

  if (adminPassword.length < 8) {
    throw new Error('SEED_ADMIN_PASSWORD deve ter no mínimo 8 caracteres.');
  }

  const email = adminEmail.trim().toLowerCase();

  await prisma.usuario.upsert({
    where: { email },
    update: { role: 'admin', ativo: true },
    create: {
      nome: process.env.SEED_ADMIN_NAME || 'Administrador',
      email,
      senha: await bcrypt.hash(adminPassword, 12),
      telefone: process.env.SEED_ADMIN_PHONE || null,
      role: 'admin'
    }
  });

  // `update: {}` deliberado: rodar o seed de novo não sobrescreve o que o
  // administrador já configurou pelo painel.
  await prisma.configuracaoEmpresa.upsert({
    where: { id: SINGLETON_ID },
    update: {},
    create: { id: SINGLETON_ID }
  });

  await prisma.configuracaoAgendamento.upsert({
    where: { id: SINGLETON_ID },
    update: {},
    create: { id: SINGLETON_ID }
  });

  // Segunda a sexta 09:00–18:00, sábado 09:00–14:00, domingo fechado.
  const totalHorarios = await prisma.horarioFuncionamento.count();

  if (totalHorarios === 0) {
    await prisma.horarioFuncionamento.createMany({
      data: [
        ...[1, 2, 3, 4, 5].map((diaSemana) => ({
          diaSemana,
          inicio: '09:00',
          fim: '18:00'
        })),
        { diaSemana: 6, inicio: '09:00', fim: '14:00' }
      ]
    });
  }

  const categorias = ['Cabelo', 'Barba', 'Combos', 'Tratamentos', 'Outros'];

  await prisma.categoriaServico.createMany({
    data: categorias.map((nome, indice) => ({ nome, ordem: indice })),
    skipDuplicates: true
  });

  // Todos os canais começam desligados: nada é enviado ao cliente antes de o
  // administrador configurar a integração e ligar explicitamente.
  const eventos = [
    'AGENDAMENTO_CRIADO',
    'AGENDAMENTO_CONFIRMADO',
    'AGENDAMENTO_REAGENDADO',
    'AGENDAMENTO_CANCELADO',
    'AGENDAMENTO_CONCLUIDO',
    'LEMBRETE_24H',
    'LEMBRETE_2H',
    'PEDIDO_AVALIACAO'
  ] as const;

  const canais = ['EMAIL', 'WHATSAPP'] as const;

  await prisma.configuracaoNotificacao.createMany({
    data: eventos.flatMap((evento) =>
      canais.map((canal) => ({ evento, canal, ativo: false }))
    ),
    skipDuplicates: true
  });
}

main()
  .catch((erro) => {
    // eslint-disable-next-line no-console
    console.error(
      'Falha no seed:',
      erro instanceof Error ? erro.message : 'erro desconhecido'
    );
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
