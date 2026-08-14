import { describe, expect, it } from 'vitest';

import {
  combinarResultadosPorProfissional,
  MENSAGENS_INDISPONIBILIDADE,
  type ResultadoSlots
} from '@/lib/disponibilidade';
import {
  emailDoIdToken,
  mensagemDoMotivo,
  MOTIVOS_GOOGLE
} from '@/lib/google/oauth';

/**
 * Regras puras do fluxo público em etapas e do consentimento do Google.
 */

const slots = (lista: string[]): ResultadoSlots => ({
  slots: lista,
  motivo: null
});

const semSlots = (
  motivo: NonNullable<ResultadoSlots['motivo']>
): ResultadoSlots => ({
  slots: [],
  motivo
});

describe('qualquer profissional disponível', () => {
  it('une os horários de todos e ordena', () => {
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: slots(['10:00', '14:00']) },
      { funcionarioId: 'bia', resultado: slots(['09:00', '10:00']) }
    ]);

    expect(resultado.slots).toEqual(['09:00', '10:00', '14:00']);
    expect(resultado.motivo).toBeNull();
  });

  it('registra todos os profissionais livres em cada horário', () => {
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: slots(['10:00']) },
      { funcionarioId: 'bia', resultado: slots(['10:00', '11:00']) }
    ]);

    expect(resultado.porSlot['10:00']).toEqual(['ana', 'bia']);
    expect(resultado.porSlot['11:00']).toEqual(['bia']);
  });

  it('não repete um horário oferecido por mais de um profissional', () => {
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: slots(['10:00']) },
      { funcionarioId: 'bia', resultado: slots(['10:00']) },
      { funcionarioId: 'caio', resultado: slots(['10:00']) }
    ]);

    expect(resultado.slots).toEqual(['10:00']);
  });

  it('ignora o motivo de quem não tem vaga se alguém tem', () => {
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: semSlots('profissional_sem_jornada') },
      { funcionarioId: 'bia', resultado: slots(['10:00']) }
    ]);

    expect(resultado.slots).toEqual(['10:00']);
    expect(resultado.motivo).toBeNull();
  });

  it('mantém o motivo comum quando ele vale para todos', () => {
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: semSlots('estabelecimento_fechado') },
      { funcionarioId: 'bia', resultado: semSlots('estabelecimento_fechado') }
    ]);

    expect(resultado.motivo).toBe('estabelecimento_fechado');
  });

  it('generaliza quando os motivos divergem', () => {
    // Dizer "a barbearia não abre neste dia" seria falso: ela abre, quem não
    // atende é a Ana.
    const resultado = combinarResultadosPorProfissional([
      { funcionarioId: 'ana', resultado: semSlots('profissional_sem_jornada') },
      { funcionarioId: 'bia', resultado: semSlots('sem_horario_livre') }
    ]);

    expect(resultado.motivo).toBe('sem_horario_livre');
  });

  it('devolve motivo genérico quando não há profissional nenhum', () => {
    const resultado = combinarResultadosPorProfissional([]);

    expect(resultado.slots).toEqual([]);
    expect(resultado.motivo).toBe('sem_horario_livre');
  });

  it('todo motivo possível tem mensagem para o cliente', () => {
    const motivos = [
      'estabelecimento_fechado',
      'profissional_sem_jornada',
      'fora_da_janela',
      'sem_horario_livre'
    ] as const;

    motivos.forEach((motivo) => {
      expect(MENSAGENS_INDISPONIBILIDADE[motivo]).toBeTruthy();
    });
  });
});

describe('consentimento do Google Agenda', () => {
  function idToken(payload: object) {
    const parte = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `cabecalho.${parte}.assinatura`;
  }

  it('lê o email do payload do id_token', () => {
    expect(emailDoIdToken(idToken({ email: 'ana@exemplo.com' }))).toBe(
      'ana@exemplo.com'
    );
  });

  it('devolve null quando o token não traz email', () => {
    expect(emailDoIdToken(idToken({ sub: '123' }))).toBeNull();
  });

  it('não estoura com token ausente ou malformado', () => {
    expect(emailDoIdToken(undefined)).toBeNull();
    expect(emailDoIdToken('')).toBeNull();
    expect(emailDoIdToken('sem-pontos')).toBeNull();
    expect(emailDoIdToken('a.nao-e-base64-json.c')).toBeNull();
  });

  it('resolve a mensagem de cada motivo conhecido', () => {
    Object.keys(MOTIVOS_GOOGLE).forEach((motivo) => {
      expect(mensagemDoMotivo(motivo)).toBe(
        MOTIVOS_GOOGLE[motivo as keyof typeof MOTIVOS_GOOGLE]
      );
    });
  });

  it('usa mensagem genérica para código desconhecido', () => {
    // Impede que um link forjado escolha o texto exibido no painel.
    const generica = 'Não foi possível conectar a agenda. Tente novamente.';

    expect(mensagemDoMotivo('<script>alert(1)</script>')).toBe(generica);
    expect(mensagemDoMotivo(undefined)).toBe(generica);
  });
});
