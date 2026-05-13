import prisma from '@/lib/prisma';

import { Search } from '@/app/(barber)/_components/search';
import { FuncionariosItem } from '../_components/funcionario-item';

// interface FuncionarioPageProps {
//   searchParams: {
//     search?: string;
//   };
// }

// export async function generateMetadata({ searchParams }: FuncionarioPageProps) {
//   return {
//     title: `Resultados para "${searchParams.search}" | stack barber`
//   };
// }

const FuncionariosPage = async () => {
  // if (!searchParams.search) {
  // 	return redirect('/');
  // }

  const funcionarios = await prisma.funcionario.findMany({
    where: {
      ativo: true
      // nome: {
      // 	contains: searchParams.search,
      // }
    }
  });

  return (
    <div className='mt-12 p-5 md:mt-0 lg:px-32'>
      <div className='2lg:hidden mt-2 mb-6'>
        <Search
          defaultSearch={{
            search: ''
          }}
        />
      </div>

      {/* <h1 className='text-sm uppercase text-gray-400 sm:text-base lg:normal-case lg:text-lg lg:text-white lg:font-bold tracking-tight'>Resultados para &quot;&quot;</h1> */}

      <div className='mt-6 mb-20 flex flex-wrap justify-center gap-6 lg:justify-start'>
        {funcionarios.map((funcionario) => (
          <div key={funcionario.id} className='w-60'>
            <FuncionariosItem funcionario={funcionario} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default FuncionariosPage;
