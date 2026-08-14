import { describe, expect, it } from 'vitest';
import { NotificationCanal, NotificationEvento } from '@prisma/client';

import { chaveDoJob, proximaTentativaApos } from '@/lib/notificacoes/eventos';
import { normalizarTelefone } from '@/features/clientes/schemas';
import { normalizarParaE164 } from '@/lib/whatsapp/client';

describe('idempotência da fila de notificações', () => {
  it('gera a mesma chave para o mesmo evento, canal e agendamento', () => {
    const a = chaveDoJob(
      NotificationEvento.AGENDAMENTO_CRIADO,
      NotificationCanal.EMAIL,
      'abc'
    );
    const b = chaveDoJob(
      NotificationEvento.AGENDAMENTO_CRIADO,
      NotificationCanal.EMAIL,
      'abc'
    );

    // A chave é `@unique` no banco: chaves iguais viram um único job, então
    // reprocessar o mesmo evento não manda mensagem repetida ao cliente.
    expect(a).toBe(b);
  });

  it('separa canais diferentes', () => {
    expect(
      chaveDoJob(
        NotificationEvento.AGENDAMENTO_CRIADO,
        NotificationCanal.EMAIL,
        'abc'
      )
    ).not.toBe(
      chaveDoJob(
        NotificationEvento.AGENDAMENTO_CRIADO,
        NotificationCanal.WHATSAPP,
        'abc'
      )
    );
  });

  it('separa lembretes de horários diferentes pelo discriminador', () => {
    // Ao reagendar, o lembrete novo não pode colidir com o do horário antigo.
    expect(
      chaveDoJob(
        NotificationEvento.LEMBRETE_24H,
        NotificationCanal.EMAIL,
        'abc',
        '2026-03-10T14:00:00.000Z'
      )
    ).not.toBe(
      chaveDoJob(
        NotificationEvento.LEMBRETE_24H,
        NotificationCanal.EMAIL,
        'abc',
        '2026-03-11T14:00:00.000Z'
      )
    );
  });
});

describe('backoff das retentativas', () => {
  it('cresce a cada tentativa', () => {
    const agora = Date.now();
    const primeira = proximaTentativaApos(0).getTime() - agora;
    const segunda = proximaTentativaApos(1).getTime() - agora;
    const terceira = proximaTentativaApos(2).getTime() - agora;

    expect(segunda).toBeGreaterThan(primeira);
    expect(terceira).toBeGreaterThan(segunda);
  });

  it('respeita o teto de 6 horas', () => {
    const espera = proximaTentativaApos(20).getTime() - Date.now();
    const seisHoras = 6 * 60 * 60 * 1000;

    expect(espera).toBeLessThanOrEqual(seisHoras + 1000);
  });
});

describe('normalização de telefone', () => {
  it('reconhece o mesmo número em formatos diferentes', () => {
    const esperado = '11999999999';

    expect(normalizarTelefone('(11) 99999-9999')).toBe(esperado);
    expect(normalizarTelefone('11999999999')).toBe(esperado);
    expect(normalizarTelefone('+55 11 99999-9999')).toBe(esperado);
    expect(normalizarTelefone('55 (11) 99999-9999')).toBe(esperado);
  });

  it('devolve null quando não há dígitos', () => {
    expect(normalizarTelefone(null)).toBeNull();
    expect(normalizarTelefone('')).toBeNull();
    expect(normalizarTelefone('sem numero')).toBeNull();
  });

  it('monta E.164 sem o "+" para a Graph API', () => {
    expect(normalizarParaE164('(11) 99999-9999')).toBe('5511999999999');
    expect(normalizarParaE164('+55 11 99999-9999')).toBe('5511999999999');
  });
});
