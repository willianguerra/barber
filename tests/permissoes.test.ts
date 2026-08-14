import { describe, expect, it } from 'vitest';

import {
  isPapelAdministrativo,
  isUserRole,
  papelTem,
  permissoesDoPapel,
  USER_ROLES
} from '@/lib/roles';

/**
 * Estes testes travam a matriz de permissões. Se alguém ampliar o acesso de
 * recepção ou profissional por engano, quebra aqui — não em produção.
 */

describe('validação de papel', () => {
  it('aceita apenas os papéis conhecidos', () => {
    expect(isUserRole('admin')).toBe(true);
    expect(isUserRole('recepcao')).toBe(true);
    expect(isUserRole('profissional')).toBe(true);
    expect(isUserRole('cliente')).toBe(true);
  });

  it('rejeita valores desconhecidos', () => {
    expect(isUserRole('superadmin')).toBe(false);
    expect(isUserRole(undefined)).toBe(false);
    expect(isUserRole(null)).toBe(false);
    expect(isUserRole('')).toBe(false);
  });
});

describe('cliente não acessa o painel', () => {
  it('não tem nenhuma permissão administrativa', () => {
    expect(permissoesDoPapel(USER_ROLES.CLIENTE)).toHaveLength(0);
  });

  it('não passa pela barreira do painel', () => {
    expect(isPapelAdministrativo(USER_ROLES.CLIENTE)).toBe(false);
    expect(papelTem(USER_ROLES.CLIENTE, 'painel.acessar')).toBe(false);
    expect(papelTem(USER_ROLES.CLIENTE, 'agenda.ver')).toBe(false);
    expect(papelTem(USER_ROLES.CLIENTE, 'configuracao.gerenciar')).toBe(false);
  });
});

describe('recepção', () => {
  it('cuida de clientes, agenda, agendamentos e pagamentos', () => {
    expect(papelTem(USER_ROLES.RECEPCAO, 'cliente.gerenciar')).toBe(true);
    expect(papelTem(USER_ROLES.RECEPCAO, 'agenda.ver')).toBe(true);
    expect(papelTem(USER_ROLES.RECEPCAO, 'agendamento.criar')).toBe(true);
    expect(papelTem(USER_ROLES.RECEPCAO, 'agendamento.cancelar')).toBe(true);
    expect(papelTem(USER_ROLES.RECEPCAO, 'pagamento.registrar')).toBe(true);
  });

  it('não mexe em configurações, financeiro nem cadastros de estrutura', () => {
    expect(papelTem(USER_ROLES.RECEPCAO, 'configuracao.gerenciar')).toBe(false);
    expect(papelTem(USER_ROLES.RECEPCAO, 'financeiro.ver')).toBe(false);
    expect(papelTem(USER_ROLES.RECEPCAO, 'usuario.gerenciar')).toBe(false);
    expect(papelTem(USER_ROLES.RECEPCAO, 'servico.gerenciar')).toBe(false);
    expect(papelTem(USER_ROLES.RECEPCAO, 'profissional.gerenciar')).toBe(false);
    expect(papelTem(USER_ROLES.RECEPCAO, 'auditoria.ver')).toBe(false);
  });
});

describe('profissional', () => {
  it('vê a agenda e bloqueia os próprios horários', () => {
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'agenda.ver')).toBe(true);
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'agenda.bloquearPropria')).toBe(
      true
    );
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'cliente.ver')).toBe(true);
  });

  it('não acessa configurações nem financeiro', () => {
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'configuracao.gerenciar')).toBe(
      false
    );
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'financeiro.ver')).toBe(false);
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'usuario.gerenciar')).toBe(false);
  });

  it('não enxerga a agenda dos colegas nem gerencia a base de clientes', () => {
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'agenda.verTodos')).toBe(false);
    expect(papelTem(USER_ROLES.PROFISSIONAL, 'cliente.gerenciar')).toBe(false);
  });
});

describe('administrador', () => {
  it('tem acesso total', () => {
    (
      [
        'painel.acessar',
        'dashboard.ver',
        'agenda.ver',
        'agenda.verTodos',
        'agendamento.criar',
        'cliente.gerenciar',
        'servico.gerenciar',
        'profissional.gerenciar',
        'pagamento.registrar',
        'financeiro.ver',
        'configuracao.gerenciar',
        'usuario.gerenciar',
        'auditoria.ver'
      ] as const
    ).forEach((permissao) => {
      expect(papelTem(USER_ROLES.ADMIN, permissao)).toBe(true);
    });
  });
});
