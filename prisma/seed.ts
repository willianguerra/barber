import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  await prisma.usuario.create({
    data: {
      nome: 'Admin',
      email: 'stack@stacksystem.com',
      senha: '$2b$10$uenGp.PCcpIS0vWFzvavqelm4noPGKBTQJy/ufenz7u4EPpNTqD2m',
      foto: 'https://res.cloudinary.com/ddlkohkd1/image/upload/v1757533121/profile-icon-design-free-vector_cpykof.jpg',
      telefone: '47991141476',
      role: 'admin'
    }
  });
}

main()
  .catch((e) => {
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
