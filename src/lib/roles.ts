/**
 * Papéis do sistema. Os valores batem com o enum `UsuarioRole` do Prisma.
 *
 * Esta instalação atende uma única barbearia — não há multi-tenant nem super
 * admin. A autorização é feita por *permissão*, não por papel: telas e rotas
 * perguntam "pode fazer X?" em vez de "é admin?", o que evita espalhar
 * comparações de papel pelo código.
 */
export const USER_ROLES = {
  ADMIN: 'admin',
  RECEPCAO: 'recepcao',
  PROFISSIONAL: 'profissional',
  CLIENTE: 'cliente'
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

const TODOS_OS_PAPEIS = Object.values(USER_ROLES) as UserRole[];

export function isUserRole(role: unknown): role is UserRole {
  return TODOS_OS_PAPEIS.includes(role as UserRole);
}

export const PERMISSOES = [
  /** Acessar qualquer tela do painel administrativo. */
  'painel.acessar',
  'dashboard.ver',
  'agenda.ver',
  'agenda.verTodos',
  'agendamento.criar',
  'agendamento.editar',
  'agendamento.cancelar',
  'cliente.ver',
  'cliente.gerenciar',
  'servico.gerenciar',
  'profissional.gerenciar',
  /** Bloquear a própria agenda (folga, almoço). */
  'agenda.bloquearPropria',
  'pagamento.registrar',
  'financeiro.ver',
  'configuracao.gerenciar',
  'usuario.gerenciar',
  'auditoria.ver'
] as const;

export type Permissao = (typeof PERMISSOES)[number];

const PERMISSOES_RECEPCAO: Permissao[] = [
  'painel.acessar',
  'dashboard.ver',
  'agenda.ver',
  'agenda.verTodos',
  'agendamento.criar',
  'agendamento.editar',
  'agendamento.cancelar',
  'cliente.ver',
  'cliente.gerenciar',
  'pagamento.registrar'
];

const PERMISSOES_PROFISSIONAL: Permissao[] = [
  'painel.acessar',
  'agenda.ver',
  'agendamento.editar',
  'cliente.ver',
  'agenda.bloquearPropria'
];

const MAPA_PERMISSOES: Record<UserRole, readonly Permissao[]> = {
  [USER_ROLES.ADMIN]: PERMISSOES,
  [USER_ROLES.RECEPCAO]: PERMISSOES_RECEPCAO,
  [USER_ROLES.PROFISSIONAL]: PERMISSOES_PROFISSIONAL,
  [USER_ROLES.CLIENTE]: []
};

export function permissoesDoPapel(role: UserRole): readonly Permissao[] {
  return MAPA_PERMISSOES[role] ?? [];
}

export function papelTem(role: unknown, permissao: Permissao): boolean {
  return isUserRole(role) && permissoesDoPapel(role).includes(permissao);
}

/** Papéis que enxergam o painel administrativo. */
export const PAPEIS_ADMINISTRATIVOS: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.RECEPCAO,
  USER_ROLES.PROFISSIONAL
];

export function isPapelAdministrativo(role: unknown): boolean {
  return isUserRole(role) && PAPEIS_ADMINISTRATIVOS.includes(role);
}

export const ROTULOS_PAPEL: Record<UserRole, string> = {
  [USER_ROLES.ADMIN]: 'Administrador',
  [USER_ROLES.RECEPCAO]: 'Recepção',
  [USER_ROLES.PROFISSIONAL]: 'Profissional',
  [USER_ROLES.CLIENTE]: 'Cliente'
};
