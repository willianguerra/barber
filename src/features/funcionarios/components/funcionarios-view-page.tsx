import { notFound } from 'next/navigation';
import FuncionarioForm from './funcionarios-form';
import { BuscarFuncionario } from '../actions/get-funcionarios';

type TFuncionarioViewPageProps = {
  funcionariosId: string;
};

export default async function FuncionarioViewPage({
  funcionariosId
}: TFuncionarioViewPageProps) {
  let funcionario = null;
  let pageTitle = 'Criar novo funcionário';

  console.log('FuncionarioViewPage funcionariosId:', funcionariosId);
  if (funcionariosId !== 'new') {
    const data = await BuscarFuncionario(funcionariosId);
    funcionario = data;
    if (!funcionario) {
      notFound();
    }
    pageTitle = `Edição do funcionário: ${funcionario.nome}`;
  }

  const initialData = funcionario
    ? {
        id: funcionario.id,
        nome: funcionario.nome,
        email: funcionario.email,
        telefone: funcionario.telefone ?? '',
        foto: funcionario.foto
      }
    : null;

  return <FuncionarioForm initialData={initialData} pageTitle={pageTitle} />;
}
