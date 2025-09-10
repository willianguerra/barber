import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma'; // ajuste o caminho conforme sua estrutura
import bcrypt from 'bcryptjs';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(req: Request) {
  try {
    // Obtém os dados enviados via multipart/form-data
    const formData = await req.formData();
    const nome = formData.get('nome') as string;
    const email = formData.get('email') as string;
    const senha = formData.get('senha') as string;
    const telefone = formData.get('telefone') as string | null;
    const fotoFile = formData.get('foto');
    const image = formData.get('image') as string;
    const isGoogleProvider = formData.get('google') === 'true';

    // Valida campos obrigatórios:
    // Se não for login social, o arquivo de foto é obrigatório
    if (!nome || !email || !senha || (!isGoogleProvider && !fotoFile)) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não informados.' },
        { status: 400 }
      );
    }

    // Validação: verifica se já existe um usuário com o email informado
    const existingUserByEmail = await prisma.usuario.findUnique({
      where: { email }
    });
    if (existingUserByEmail) {
      return NextResponse.json(
        { error: 'Já existe um usuário com este email.' },
        { status: 400 }
      );
    }

    // Validação: se telefone for informado, verifica se já existe um usuário com o mesmo telefone
    if (telefone) {
      const existingUserByTelefone = await prisma.usuario.findFirst({
        where: { telefone }
      });
      if (existingUserByTelefone) {
        return NextResponse.json(
          { error: 'Já existe um usuário com este telefone.' },
          { status: 400 }
        );
      }
    }

    // Criptografa a senha
    const hashedPassword = await bcrypt.hash(senha, 10);
    console.log(hashedPassword);

    // Cria o usuário inicialmente sem a foto (campo temporário vazio)
    let usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: hashedPassword,
        foto: isGoogleProvider ? image : '', // Será atualizado após o upload da imagem se não for Google
        telefone: telefone || undefined,
        role: 'cliente'
      }
    });

    if (!isGoogleProvider) {
      // Processa o arquivo da foto
      const file = fotoFile as File;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Define a pasta para salvar a imagem (pasta public/uploads)
      const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
      await fs.mkdir(uploadsDir, { recursive: true });

      // Obtém a extensão do arquivo e utiliza o id do usuário para nomeá-lo
      const extension = path.extname(file.name);
      const fileName = `${usuario.id}${extension}`;
      const filePath = path.join(uploadsDir, fileName);
      await fs.writeFile(filePath, buffer);

      // Define o caminho relativo da imagem para acesso público
      const relativeFilePath = `/uploads/${fileName}`;

      // Atualiza o registro do usuário com o caminho da imagem
      usuario = await prisma.usuario.update({
        where: { id: usuario.id },
        data: { foto: relativeFilePath }
      });
    }

    return NextResponse.json(usuario, { status: 201 });
  } catch (error) {
    console.error('Erro no cadastro de usuário:', error);
    return NextResponse.json(
      { error: 'Erro interno ao criar usuário.' },
      { status: 500 }
    );
  }
}
