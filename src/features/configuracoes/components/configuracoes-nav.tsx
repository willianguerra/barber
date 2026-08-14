'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@/lib/utils';

const SECOES = [
  { href: '/admin/dashboard/configuracoes/empresa', titulo: 'Empresa' },
  { href: '/admin/dashboard/configuracoes/aparencia', titulo: 'Aparência' },
  { href: '/admin/dashboard/configuracoes/agenda', titulo: 'Agenda' },
  { href: '/admin/dashboard/configuracoes/horarios', titulo: 'Horários' },
  {
    href: '/admin/dashboard/configuracoes/notificacoes',
    titulo: 'Notificações'
  },
  { href: '/admin/dashboard/configuracoes/integracoes', titulo: 'Integrações' },
  { href: '/admin/dashboard/configuracoes/usuarios', titulo: 'Usuários' }
] as const;

export function ConfiguracoesNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label='Seções de configuração'
      className='border-border -mx-1 flex gap-1 overflow-x-auto border-b px-1 [&::-webkit-scrollbar]:hidden'
    >
      {SECOES.map((secao) => {
        const ativa = pathname === secao.href;

        return (
          <Link
            key={secao.href}
            href={secao.href}
            aria-current={ativa ? 'page' : undefined}
            className={cn(
              'relative shrink-0 rounded-t-md px-3 py-2 text-sm font-medium transition-colors',
              'focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-none',
              ativa
                ? 'text-foreground after:bg-primary after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:rounded-full after:content-[""]'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {secao.titulo}
          </Link>
        );
      })}
    </nav>
  );
}
