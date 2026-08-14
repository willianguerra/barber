import type { Metadata } from 'next';

import { getConfiguracaoEmpresa } from '@/lib/configuracao';
import { EmpresaForm } from '@/features/configuracoes/components/empresa-form';

export const metadata: Metadata = {
  title: 'Empresa'
};

export default async function EmpresaPage() {
  const empresa = await getConfiguracaoEmpresa();

  return (
    <EmpresaForm
      valores={{
        nome: empresa.nome,
        nomeFantasia: empresa.nomeFantasia ?? '',
        descricao: empresa.descricao ?? '',
        telefone: empresa.telefone ?? '',
        whatsapp: empresa.whatsapp ?? '',
        email: empresa.email ?? '',
        endereco: empresa.endereco ?? '',
        numero: empresa.numero ?? '',
        complemento: empresa.complemento ?? '',
        bairro: empresa.bairro ?? '',
        cidade: empresa.cidade ?? '',
        estado: empresa.estado ?? '',
        cep: empresa.cep ?? '',
        instagram: empresa.instagram ?? '',
        site: empresa.site ?? '',
        timezone: empresa.timezone,
        moeda: empresa.moeda
      }}
    />
  );
}
