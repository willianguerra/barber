import { NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import bcrypt from 'bcryptjs';
import { v2 as cloudinary } from 'cloudinary';

// Configuração do Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export async function POST(req: Request) {
  try {
    const formData = await req.formData();
    const nome = formData.get('nome') as string;
    const email = formData.get('email') as string;
    const senha = formData.get('senha') as string;
    const telefone = formData.get('telefone') as string | null;
    const fotoFile = formData.get('foto');
    const image = formData.get('image') as string;
    const isGoogleProvider = formData.get('google') === 'true';

    // Validação básica
    if (!nome || !email || !senha || (!isGoogleProvider && !fotoFile)) {
      return NextResponse.json(
        { error: 'Campos obrigatórios não informados.' },
        { status: 400 }
      );
    }

    // Validação: email único
    const existingUserByEmail = await prisma.usuario.findUnique({
      where: { email }
    });
    if (existingUserByEmail) {
      return NextResponse.json(
        { error: 'Já existe um usuário com este email.' },
        { status: 400 }
      );
    }

    // Validação: telefone único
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

    // Cria o usuário inicialmente
    let usuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: hashedPassword,
        foto: isGoogleProvider ? image : '', // será atualizado após upload
        telefone: telefone || undefined,
        role: 'cliente'
      }
    });

    // Upload no Cloudinary caso não seja Google
    if (!isGoogleProvider && fotoFile) {
      const file = fotoFile as File;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      const uploadResult = await new Promise<any>((resolve, reject) => {
        cloudinary.uploader
          .upload_stream(
            {
              folder: 'usuarios', // opcional: organiza em pasta
              public_id: usuario.id.toString(), // usa o ID como nome
              overwrite: true
            },
            (error, result) => {
              if (error) reject(error);
              else resolve(result);
            }
          )
          .end(buffer);
      });

      // Atualiza com a URL da imagem do Cloudinary
      usuario = await prisma.usuario.update({
        where: { id: usuario.id },
        data: { foto: uploadResult.secure_url }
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
