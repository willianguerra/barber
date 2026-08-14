import { describe, expect, it } from 'vitest';

import {
  horaParaMinutos,
  intersectarJanelas,
  minutosParaHora,
  sobrepoe
} from '@/lib/disponibilidade';

/**
 * Testes das regras puras do motor de disponibilidade — a parte que decide se
 * um horário pode ou não ser vendido. As funções que tocam o banco são
 * exercitadas pelo fluxo real; aqui ficam as invariantes que não podem quebrar.
 */

describe('conversão de horário', () => {
  it('converte HH:MM para minutos desde a meia-noite', () => {
    expect(horaParaMinutos('00:00')).toBe(0);
    expect(horaParaMinutos('09:30')).toBe(570);
    expect(horaParaMinutos('23:59')).toBe(1439);
  });

  it('faz o caminho de volta preservando o valor', () => {
    ['00:00', '08:15', '13:45', '23:59'].forEach((hora) => {
      expect(minutosParaHora(horaParaMinutos(hora))).toBe(hora);
    });
  });
});

describe('sobreposição de intervalos', () => {
  const intervalo = (inicio: string, fim: string) => ({
    inicio: new Date(`2026-03-10T${inicio}:00`),
    fim: new Date(`2026-03-10T${fim}:00`)
  });

  it('detecta sobreposição parcial', () => {
    expect(
      sobrepoe(intervalo('09:00', '10:00'), intervalo('09:30', '10:30'))
    ).toBe(true);
  });

  it('detecta contenção total', () => {
    expect(
      sobrepoe(intervalo('09:00', '12:00'), intervalo('10:00', '11:00'))
    ).toBe(true);
  });

  it('trata o intervalo como semi-aberto: fim encostando no início não conflita', () => {
    // Um corte que termina 10:00 e outro que começa 10:00 são compatíveis —
    // se isto virar `true`, a agenda perde metade dos horários vendáveis.
    expect(
      sobrepoe(intervalo('09:00', '10:00'), intervalo('10:00', '11:00'))
    ).toBe(false);
  });

  it('não acusa conflito entre intervalos distantes', () => {
    expect(
      sobrepoe(intervalo('09:00', '10:00'), intervalo('14:00', '15:00'))
    ).toBe(false);
  });

  it('é simétrica', () => {
    const a = intervalo('09:00', '10:00');
    const b = intervalo('09:30', '10:30');
    expect(sobrepoe(a, b)).toBe(sobrepoe(b, a));
  });
});

describe('interseção entre expediente e jornada do profissional', () => {
  it('limita a jornada do profissional ao horário da barbearia', () => {
    // O profissional diz que atende 07:00→20:00, mas a barbearia abre 09:00→18:00.
    const resultado = intersectarJanelas(
      [{ inicio: 540, fim: 1080 }],
      [{ inicio: 420, fim: 1200 }]
    );

    expect(resultado).toEqual([{ inicio: 540, fim: 1080 }]);
  });

  it('preserva uma jornada mais restrita que a da barbearia', () => {
    const resultado = intersectarJanelas(
      [{ inicio: 540, fim: 1080 }],
      [{ inicio: 600, fim: 720 }]
    );

    expect(resultado).toEqual([{ inicio: 600, fim: 720 }]);
  });

  it('lida com almoço: dois blocos no mesmo dia', () => {
    const expediente = [{ inicio: 480, fim: 1080 }]; // 08:00 → 18:00
    const jornada = [
      { inicio: 480, fim: 720 }, // 08:00 → 12:00
      { inicio: 810, fim: 1080 } // 13:30 → 18:00
    ];

    expect(intersectarJanelas(expediente, jornada)).toEqual([
      { inicio: 480, fim: 720 },
      { inicio: 810, fim: 1080 }
    ]);
  });

  it('devolve vazio quando as janelas não se tocam', () => {
    // Profissional só de manhã, barbearia só à tarde: ninguém atende.
    expect(
      intersectarJanelas(
        [{ inicio: 780, fim: 1080 }],
        [{ inicio: 480, fim: 720 }]
      )
    ).toEqual([]);
  });

  it('devolve vazio quando o estabelecimento está fechado', () => {
    expect(intersectarJanelas([], [{ inicio: 480, fim: 1080 }])).toEqual([]);
  });

  it('devolve as janelas ordenadas por início', () => {
    const resultado = intersectarJanelas(
      [
        { inicio: 810, fim: 1080 },
        { inicio: 480, fim: 720 }
      ],
      [{ inicio: 0, fim: 1440 }]
    );

    expect(resultado.map((janela) => janela.inicio)).toEqual([480, 810]);
  });
});
