'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ROTULOS_PAPEL, USER_ROLES, type UserRole } from '@/lib/roles';
import { iniciais } from '@/lib/images';

import { alterarPapelUsuario, alternarUsuarioAtivo } from '../usuarios-actions';

export type UsuarioLinha = {
  id: string;
  nome: string;
  email: string | null;
  foto: string | null;
  role: UserRole;
  ativo: boolean;
};

const PAPEIS: UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.RECEPCAO,
  USER_ROLES.PROFISSIONAL,
  USER_ROLES.CLIENTE
];

export function UsuariosTabela({
  usuarios,
  usuarioAtualId
}: {
  usuarios: UsuarioLinha[];
  usuarioAtualId: string;
}) {
  const [pendente, iniciarTransicao] = useTransition();

  function mudarPapel(usuarioId: string, role: UserRole) {
    iniciarTransicao(async () => {
      const resultado = await alterarPapelUsuario({ usuarioId, role });

      if (resultado.ok) {
        toast.success('Papel atualizado.');
      } else {
        toast.error(resultado.erro);
      }
    });
  }

  function mudarAtivo(usuarioId: string, ativo: boolean) {
    iniciarTransicao(async () => {
      const resultado = await alternarUsuarioAtivo({ usuarioId, ativo });

      if (resultado.ok) {
        toast.success(ativo ? 'Usuário reativado.' : 'Usuário desativado.');
      } else {
        toast.error(resultado.erro);
      }
    });
  }

  if (usuarios.length === 0) {
    return (
      <p className='text-muted-foreground border-border rounded-lg border border-dashed p-6 text-center text-sm'>
        Nenhum usuário com acesso ao painel além de você.
      </p>
    );
  }

  return (
    <div className='overflow-x-auto'>
      <table className='w-full min-w-2xl border-collapse text-sm'>
        <thead>
          <tr className='border-border text-muted-foreground border-b text-left'>
            <th className='py-2 font-medium'>Usuário</th>
            <th className='w-52 py-2 font-medium'>Papel</th>
            <th className='w-24 py-2 text-center font-medium'>Ativo</th>
          </tr>
        </thead>
        <tbody className='divide-border divide-y'>
          {usuarios.map((usuario) => {
            const ehVoce = usuario.id === usuarioAtualId;

            return (
              <tr key={usuario.id}>
                <td className='py-3 pr-4'>
                  <div className='flex items-center gap-3'>
                    <Avatar className='size-9'>
                      <AvatarImage src={usuario.foto ?? undefined} />
                      <AvatarFallback>{iniciais(usuario.nome)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className='font-medium'>
                        {usuario.nome}
                        {ehVoce && (
                          <span className='text-muted-foreground ml-2 text-xs'>
                            (você)
                          </span>
                        )}
                      </p>
                      <p className='text-muted-foreground text-xs'>
                        {usuario.email ?? 'sem email'}
                      </p>
                    </div>
                  </div>
                </td>
                <td className='py-3 pr-4'>
                  <Select
                    value={usuario.role}
                    disabled={pendente || ehVoce}
                    onValueChange={(valor) =>
                      mudarPapel(usuario.id, valor as UserRole)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PAPEIS.map((papel) => (
                        <SelectItem key={papel} value={papel}>
                          {ROTULOS_PAPEL[papel]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className='py-3 text-center'>
                  <Switch
                    aria-label={`Ativar ${usuario.nome}`}
                    checked={usuario.ativo}
                    disabled={pendente || ehVoce}
                    onCheckedChange={(valor) => mudarAtivo(usuario.id, valor)}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
