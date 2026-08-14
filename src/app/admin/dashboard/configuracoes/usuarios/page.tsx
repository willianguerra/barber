import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import prisma from '@/lib/prisma';
import { requirePermissao } from '@/lib/auth-guards';
import { PAPEIS_ADMINISTRATIVOS } from '@/lib/roles';
import {
  UsuariosTabela,
  type UsuarioLinha
} from '@/features/configuracoes/components/usuarios-tabela';

export const metadata: Metadata = {
  title: 'Usuários'
};

export default async function UsuariosPage() {
  const session = await requirePermissao('usuario.gerenciar');

  if (!session) {
    redirect('/admin/dashboard/overview');
  }

  // Só quem tem (ou teve) acesso ao painel. A base de clientes fica no módulo
  // Clientes, que é outra coisa — aqui é controle de acesso.
  const usuarios = await prisma.usuario.findMany({
    where: { role: { in: [...PAPEIS_ADMINISTRATIVOS] } },
    orderBy: [{ role: 'asc' }, { nome: 'asc' }],
    select: {
      id: true,
      nome: true,
      email: true,
      foto: true,
      role: true,
      ativo: true
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Usuários do painel</CardTitle>
        <CardDescription>
          <strong>Administrador</strong> tem acesso total.{' '}
          <strong>Recepção</strong> cuida de clientes, agenda, agendamentos e
          pagamentos. <strong>Profissional</strong> vê a própria agenda e pode
          bloquear os próprios horários. Para promover alguém, o usuário precisa
          já ter uma conta no sistema.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <UsuariosTabela
          usuarios={usuarios as UsuarioLinha[]}
          usuarioAtualId={session.user.id}
        />
      </CardContent>
    </Card>
  );
}
