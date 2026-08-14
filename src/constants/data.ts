import { NavItem } from 'types';
import type { Permissao } from '@/lib/roles';

/**
 * Navegação do painel. Também alimenta a busca por comando (Cmd/Ctrl+K).
 *
 * Cada item declara a permissão necessária; a sidebar filtra pelo papel do
 * usuário, então recepção e profissional não veem menus que levariam a um
 * redirecionamento. O middleware e cada rota checam de novo no servidor — o
 * filtro aqui é conveniência, não segurança.
 */
export type NavGroup = {
  titulo: string;
  itens: (NavItem & { permissao: Permissao })[];
};

export const navGroups: NavGroup[] = [
  {
    titulo: 'Principal',
    itens: [
      {
        title: 'Dashboard',
        url: '/admin/dashboard/overview',
        icon: 'dashboard',
        shortcut: ['d', 'd'],
        permissao: 'dashboard.ver',
        items: []
      },
      {
        title: 'Agenda',
        url: '/admin/dashboard/agendamento?view=agenda',
        icon: 'notebookpen',
        shortcut: ['a', 'a'],
        permissao: 'agenda.ver',
        items: []
      },
      {
        title: 'Clientes',
        url: '/admin/dashboard/clientes',
        icon: 'user',
        shortcut: ['c', 'c'],
        permissao: 'cliente.ver',
        items: []
      }
    ]
  },
  {
    titulo: 'Gestão',
    itens: [
      {
        title: 'Profissionais',
        url: '/admin/dashboard/funcionarios',
        icon: 'userPen',
        shortcut: ['p', 'p'],
        permissao: 'profissional.gerenciar',
        items: []
      },
      {
        title: 'Serviços',
        url: '/admin/dashboard/servicos',
        icon: 'scissors',
        shortcut: ['s', 's'],
        permissao: 'servico.gerenciar',
        items: []
      },
      {
        title: 'Financeiro',
        url: '/admin/dashboard/financeiro',
        icon: 'wallet',
        shortcut: ['f', 'f'],
        permissao: 'financeiro.ver',
        items: []
      }
    ]
  },
  {
    titulo: 'Sistema',
    itens: [
      {
        title: 'Configurações',
        url: '/admin/dashboard/configuracoes/empresa',
        icon: 'settings',
        shortcut: ['g', 'g'],
        permissao: 'configuracao.gerenciar',
        items: []
      }
    ]
  }
];

/** Lista achatada, para a paleta de comandos. */
export const navItems: NavItem[] = navGroups.flatMap((grupo) => grupo.itens);
