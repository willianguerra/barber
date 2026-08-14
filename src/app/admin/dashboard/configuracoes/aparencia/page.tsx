import type { Metadata } from 'next';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { getConfiguracaoEmpresa, nomeExibicao } from '@/lib/configuracao';
import { cloudinaryConfigurado } from '@/lib/upload';
import { AparenciaForm } from '@/features/configuracoes/components/aparencia-form';
import { ImageUploadField } from '@/features/configuracoes/components/image-upload-field';

export const metadata: Metadata = {
  title: 'Aparência'
};

const IMAGENS = [
  {
    campo: 'logo' as const,
    rotulo: 'Logo principal',
    descricao:
      'Usada no menu lateral, na tela de login, na página pública e nos emails. PNG ou SVG com fundo transparente.',
    aspecto: 'largo' as const
  },
  {
    campo: 'logoCompacta' as const,
    rotulo: 'Logo reduzida',
    descricao:
      'Versão quadrada, mostrada quando o menu lateral está recolhido.',
    aspecto: 'quadrado' as const
  },
  {
    campo: 'favicon' as const,
    rotulo: 'Favicon',
    descricao: 'Ícone da aba do navegador. Ideal 32×32 ou 64×64.',
    aspecto: 'quadrado' as const
  },
  {
    campo: 'banner' as const,
    rotulo: 'Imagem de capa',
    descricao:
      'Aparece no topo da página pública e ao compartilhar o link em redes sociais.',
    aspecto: 'banner' as const
  },
  {
    campo: 'imagemPublica' as const,
    rotulo: 'Imagem de fundo da página pública',
    descricao: 'Fundo decorativo da página de agendamento.',
    aspecto: 'banner' as const
  }
];

export default async function AparenciaPage() {
  const empresa = await getConfiguracaoEmpresa();
  const uploadDisponivel = cloudinaryConfigurado();

  return (
    <div className='space-y-6'>
      <Card>
        <CardHeader>
          <CardTitle>Imagens da marca</CardTitle>
          <CardDescription>
            Formatos aceitos: JPG, PNG, WebP, SVG e ICO.
          </CardDescription>
        </CardHeader>
        <CardContent className='space-y-6'>
          {uploadDisponivel ? (
            IMAGENS.map((imagem) => (
              <ImageUploadField
                key={imagem.campo}
                campo={imagem.campo}
                rotulo={imagem.rotulo}
                descricao={imagem.descricao}
                aspecto={imagem.aspecto}
                valorAtual={empresa[imagem.campo]}
              />
            ))
          ) : (
            <div className='border-border bg-muted/30 rounded-lg border border-dashed p-6 text-center'>
              <p className='font-medium'>Upload de imagens não configurado</p>
              <p className='text-muted-foreground mx-auto mt-1 max-w-md text-sm'>
                Defina <code>CLOUDINARY_CLOUD_NAME</code>,{' '}
                <code>CLOUDINARY_API_KEY</code> e{' '}
                <code>CLOUDINARY_API_SECRET</code> no ambiente para enviar logo,
                favicon e capa. As cores abaixo funcionam normalmente.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <AparenciaForm
        nomeEmpresa={nomeExibicao(empresa)}
        valores={{
          primaryColor: empresa.primaryColor,
          secondaryColor: empresa.secondaryColor,
          accentColor: empresa.accentColor,
          themeMode: empresa.themeMode,
          borderRadius: empresa.borderRadius as
            | '0rem'
            | '0.25rem'
            | '0.5rem'
            | '0.75rem'
            | '1rem'
            | '1.5rem',
          welcomeMessage: empresa.welcomeMessage ?? ''
        }}
      />
    </div>
  );
}
