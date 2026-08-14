'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar
} from '@/components/ui/sidebar';
import { navGroups } from '@/constants/data';
import { ChevronsUpDown, LogOut, Scissors, UserCog } from 'lucide-react';
import { signOut, useSession } from 'next-auth/react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';

import { Icons } from '../icons';
import { iniciais } from '@/lib/images';
import { papelTem, ROTULOS_PAPEL, isUserRole } from '@/lib/roles';

export type IdentidadeSidebar = {
  nome: string;
  logo: string | null;
  logoCompacta: string | null;
};

export default function AppSidebar({
  identidade
}: {
  identidade: IdentidadeSidebar;
}) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { state } = useSidebar();

  const papel = session?.user?.role;
  const recolhida = state === 'collapsed';

  // Só mostra o que o papel do usuário realmente consegue abrir.
  const gruposVisiveis = navGroups
    .map((grupo) => ({
      ...grupo,
      itens: grupo.itens.filter((item) => papelTem(papel, item.permissao))
    }))
    .filter((grupo) => grupo.itens.length > 0);

  const logoExibida = recolhida
    ? (identidade.logoCompacta ?? identidade.logo)
    : (identidade.logo ?? identidade.logoCompacta);

  return (
    <Sidebar collapsible='icon'>
      <SidebarHeader>
        <Link
          href='/admin/dashboard/overview'
          className='text-sidebar-accent-foreground flex items-center gap-2 py-2'
        >
          <div className='bg-sidebar-primary text-sidebar-primary-foreground relative flex aspect-square size-8 shrink-0 items-center justify-center overflow-hidden rounded-lg'>
            {logoExibida ? (
              <Image
                src={logoExibida}
                alt={identidade.nome}
                fill
                className='object-contain p-1'
              />
            ) : (
              <Scissors className='size-4' />
            )}
          </div>
          <div className='grid flex-1 text-left text-sm leading-tight'>
            <span className='truncate font-semibold'>{identidade.nome}</span>
            {isUserRole(papel) && (
              <span className='truncate text-xs'>{ROTULOS_PAPEL[papel]}</span>
            )}
          </div>
        </Link>
      </SidebarHeader>

      <SidebarContent className='overflow-x-hidden'>
        {gruposVisiveis.map((grupo) => (
          <SidebarGroup key={grupo.titulo}>
            <SidebarGroupLabel>{grupo.titulo}</SidebarGroupLabel>
            <SidebarMenu>
              {grupo.itens.map((item) => {
                const Icon = item.icon ? Icons[item.icon] : Icons.logo;
                // `startsWith` para que sub-rotas (ex.: Configurações →
                // Aparência) mantenham o item pai marcado.
                const base = item.url.split('?')[0];
                const ativo = pathname.startsWith(base);

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      asChild
                      tooltip={item.title}
                      isActive={ativo}
                    >
                      <Link href={item.url}>
                        <Icon />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <SidebarMenuButton
                  size='lg'
                  className='data-[state=open]:bg-sidebar-accent data-[state=open]:text-sidebar-accent-foreground'
                >
                  <Avatar className='h-8 w-8 rounded-lg'>
                    <AvatarImage
                      src={session?.user?.image || undefined}
                      alt={session?.user?.name || ''}
                    />
                    <AvatarFallback className='rounded-lg'>
                      {iniciais(session?.user?.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className='grid flex-1 text-left text-sm leading-tight'>
                    <span className='truncate font-semibold'>
                      {session?.user?.name || ''}
                    </span>
                    <span className='truncate text-xs'>
                      {session?.user?.email || ''}
                    </span>
                  </div>
                  <ChevronsUpDown className='ml-auto size-4' />
                </SidebarMenuButton>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                className='w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg'
                side='bottom'
                align='end'
                sideOffset={4}
              >
                <DropdownMenuLabel className='p-0 font-normal'>
                  <div className='flex items-center gap-2 px-1 py-1.5 text-left text-sm'>
                    <Avatar className='h-8 w-8 rounded-lg'>
                      <AvatarImage
                        src={session?.user?.image || undefined}
                        alt={session?.user?.name || ''}
                      />
                      <AvatarFallback className='rounded-lg'>
                        {iniciais(session?.user?.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className='grid flex-1 text-left text-sm leading-tight'>
                      <span className='truncate font-semibold'>
                        {session?.user?.name || ''}
                      </span>
                      <span className='truncate text-xs'>
                        {session?.user?.email || ''}
                      </span>
                    </div>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {papelTem(papel, 'configuracao.gerenciar') && (
                  <DropdownMenuItem asChild>
                    <Link href='/admin/dashboard/configuracoes/empresa'>
                      <UserCog />
                      Configurações
                    </Link>
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem onClick={() => signOut({ callbackUrl: '/' })}>
                  <LogOut />
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
