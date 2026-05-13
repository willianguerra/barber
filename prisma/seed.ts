import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const adminEmail = process.env.SEED_ADMIN_EMAIL;
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'Defina SEED_ADMIN_EMAIL e SEED_ADMIN_PASSWORD antes de rodar o seed.'
    );
  }

  await prisma.usuario.upsert({
    where: {
      email: adminEmail.trim().toLowerCase()
    },
    update: {
      role: 'admin'
    },
    create: {
      nome: process.env.SEED_ADMIN_NAME || 'Admin',
      email: adminEmail.trim().toLowerCase(),
      senha: await bcrypt.hash(adminPassword, 12),
      foto:
        process.env.SEED_ADMIN_FOTO ||
        'https://res.cloudinary.com/ddlkohkd1/image/upload/v1757533121/profile-icon-design-free-vector_cpykof.jpg',
      telefone: process.env.SEED_ADMIN_PHONE,
      role: 'admin'
    }
  });
}

main()
  .catch(() => {
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
