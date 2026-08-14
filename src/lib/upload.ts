import { v2 as cloudinary } from 'cloudinary';

import { logger } from '@/lib/logger';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

export const TIPOS_IMAGEM_ACEITOS = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon'
]);

export const TAMANHO_MAXIMO_IMAGEM = 2 * 1024 * 1024; // 2 MB

export function cloudinaryConfigurado(): boolean {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export type ResultadoValidacao =
  | { valido: true; arquivo: File }
  | { valido: false; erro: string };

/**
 * Valida tipo e tamanho antes de qualquer upload.
 *
 * `file.type` vem do cliente e não é confiável sozinho; a checagem existe para
 * dar erro amigável cedo. A defesa real é o Cloudinary receber `resource_type:
 * 'image'`, que rejeita qualquer coisa que não decodifique como imagem.
 */
export function validarImagem(
  valor: FormDataEntryValue | null,
  { tamanhoMaximo = TAMANHO_MAXIMO_IMAGEM } = {}
): ResultadoValidacao {
  if (!(valor instanceof File) || valor.size === 0) {
    return { valido: false, erro: 'Selecione um arquivo de imagem.' };
  }

  if (!TIPOS_IMAGEM_ACEITOS.has(valor.type)) {
    return {
      valido: false,
      erro: 'Formato não suportado. Use JPG, PNG, WebP, SVG ou ICO.'
    };
  }

  if (valor.size > tamanhoMaximo) {
    const mb = Math.round((tamanhoMaximo / (1024 * 1024)) * 10) / 10;
    return { valido: false, erro: `A imagem deve ter no máximo ${mb} MB.` };
  }

  return { valido: true, arquivo: valor };
}

type UploadParams = {
  arquivo: File;
  pasta: string;
  publicId: string;
};

export async function enviarImagem({
  arquivo,
  pasta,
  publicId
}: UploadParams): Promise<string> {
  if (!cloudinaryConfigurado()) {
    throw new Error('Upload de imagens não configurado.');
  }

  const buffer = Buffer.from(await arquivo.arrayBuffer());

  return new Promise<string>((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        {
          folder: pasta,
          public_id: publicId,
          overwrite: true,
          resource_type: 'image',
          invalidate: true
        },
        (erro, resultado) => {
          if (erro || !resultado?.secure_url) {
            logger.error('Falha no upload para o Cloudinary', {
              pasta,
              publicId,
              erro
            });
            return reject(erro ?? new Error('Upload falhou.'));
          }

          resolve(resultado.secure_url);
        }
      )
      .end(buffer);
  });
}

export async function removerImagem(pasta: string, publicId: string) {
  if (!cloudinaryConfigurado()) {
    return;
  }

  try {
    await cloudinary.uploader.destroy(`${pasta}/${publicId}`, {
      resource_type: 'image',
      invalidate: true
    });
  } catch (erro) {
    // Falha ao remover no CDN não deve impedir a remoção da referência no banco.
    logger.warn('Não foi possível remover a imagem no Cloudinary', {
      pasta,
      publicId,
      erro
    });
  }
}
