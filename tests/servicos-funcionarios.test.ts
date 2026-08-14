import { describe, expect, it } from 'vitest';

import { servicoSchema } from '@/features/servicos/schemas';
import {
  funcionarioSchema,
  jornadaSchema
} from '@/features/funcionarios/schemas';

const servicoBase = {
  nome: 'Corte masculino',
  descricao: '',
  categoriaId: '',
  duracao: 30,
  intervaloApos: 0,
  preco: 45,
  color: 'blue' as const,
  ativo: true,
  funcionarioIds: []
};

describe('validação de serviço', () => {
  it('aceita um serviço válido', () => {
    expect(servicoSchema.safeParse(servicoBase).success).toBe(true);
  });

  it('normaliza texto vazio para null', () => {
    const resultado = servicoSchema.parse(servicoBase);

    // O banco distingue "sem descrição" de "descrição em branco"; o formulário
    // manda string vazia, então a conversão precisa acontecer aqui.
    expect(resultado.descricao).toBeNull();
    expect(resultado.categoriaId).toBeNull();
  });

  it('rejeita duração abaixo do mínimo', () => {
    const resultado = servicoSchema.safeParse({ ...servicoBase, duracao: 2 });
    expect(resultado.success).toBe(false);
  });

  it('rejeita preço negativo', () => {
    const resultado = servicoSchema.safeParse({ ...servicoBase, preco: -1 });
    expect(resultado.success).toBe(false);
  });

  it('aceita intervalo pós-atendimento zero', () => {
    const resultado = servicoSchema.safeParse({
      ...servicoBase,
      intervaloApos: 0
    });
    expect(resultado.success).toBe(true);
  });

  it('rejeita cor fora da paleta da agenda', () => {
    const resultado = servicoSchema.safeParse({
      ...servicoBase,
      color: 'chartreuse'
    });
    expect(resultado.success).toBe(false);
  });
});

const funcionarioBase = {
  nome: 'Carlos Souza',
  email: 'Carlos@Barbearia.com.BR',
  telefone: '',
  cargo: '',
  bio: '',
  cor: 'blue' as const,
  comissao: '',
  ativo: true,
  servicoIds: []
};

describe('validação de profissional', () => {
  it('normaliza o email para minúsculas', () => {
    const resultado = funcionarioSchema.parse(funcionarioBase);
    expect(resultado.email).toBe('carlos@barbearia.com.br');
  });

  it('trata comissão vazia como ausente', () => {
    const resultado = funcionarioSchema.parse(funcionarioBase);
    expect(resultado.comissao).toBeNull();
  });

  it('aceita comissão numérica', () => {
    const resultado = funcionarioSchema.parse({
      ...funcionarioBase,
      comissao: 12.5
    });
    expect(resultado.comissao).toBe(12.5);
  });

  it('rejeita comissão acima de 100%', () => {
    const resultado = funcionarioSchema.safeParse({
      ...funcionarioBase,
      comissao: 150
    });
    expect(resultado.success).toBe(false);
  });

  it('rejeita email inválido', () => {
    const resultado = funcionarioSchema.safeParse({
      ...funcionarioBase,
      email: 'nao-e-email'
    });
    expect(resultado.success).toBe(false);
  });
});

const UUID = '11111111-1111-4111-8111-111111111111';

describe('validação da jornada', () => {
  it('aceita dois intervalos no mesmo dia (almoço)', () => {
    const resultado = jornadaSchema.safeParse({
      funcionarioId: UUID,
      intervalos: [
        { diaSemana: 1, inicio: '08:00', fim: '12:00' },
        { diaSemana: 1, inicio: '13:30', fim: '18:00' }
      ]
    });

    expect(resultado.success).toBe(true);
  });

  it('rejeita intervalos sobrepostos no mesmo dia', () => {
    // Sobreposição tornaria a geração de slots ambígua.
    const resultado = jornadaSchema.safeParse({
      funcionarioId: UUID,
      intervalos: [
        { diaSemana: 1, inicio: '08:00', fim: '13:00' },
        { diaSemana: 1, inicio: '12:00', fim: '18:00' }
      ]
    });

    expect(resultado.success).toBe(false);
  });

  it('permite os mesmos horários em dias diferentes', () => {
    const resultado = jornadaSchema.safeParse({
      funcionarioId: UUID,
      intervalos: [
        { diaSemana: 1, inicio: '08:00', fim: '18:00' },
        { diaSemana: 2, inicio: '08:00', fim: '18:00' }
      ]
    });

    expect(resultado.success).toBe(true);
  });

  it('rejeita intervalo que termina antes de começar', () => {
    const resultado = jornadaSchema.safeParse({
      funcionarioId: UUID,
      intervalos: [{ diaSemana: 1, inicio: '18:00', fim: '08:00' }]
    });

    expect(resultado.success).toBe(false);
  });

  it('aceita jornada vazia — o profissional herda o horário da barbearia', () => {
    const resultado = jornadaSchema.safeParse({
      funcionarioId: UUID,
      intervalos: []
    });

    expect(resultado.success).toBe(true);
  });
});
