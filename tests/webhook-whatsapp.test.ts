import { createHmac } from 'crypto';
import { describe, expect, it } from 'vitest';

import {
  assinaturaConfere,
  descricaoDoErro,
  extrairStatuses
} from '@/lib/whatsapp/webhook';

/**
 * O webhook grava no banco a partir de um POST vindo da internet. A assinatura
 * é a única coisa que separa um status legítimo de um forjado, então é o que
 * mais precisa de teste.
 */

const SEGREDO = 'app-secret-de-teste';

function assinar(corpo: string, segredo = SEGREDO) {
  return `sha256=${createHmac('sha256', segredo).update(corpo).digest('hex')}`;
}

describe('assinatura do webhook', () => {
  const corpo = JSON.stringify({ object: 'whatsapp_business_account' });

  it('aceita assinatura correta', () => {
    expect(assinaturaConfere(corpo, assinar(corpo), SEGREDO)).toBe(true);
  });

  it('recusa assinatura de outro segredo', () => {
    expect(assinaturaConfere(corpo, assinar(corpo, 'outro'), SEGREDO)).toBe(
      false
    );
  });

  it('recusa quando o corpo foi alterado depois de assinado', () => {
    const assinatura = assinar(corpo);
    const adulterado = JSON.stringify({ object: 'outra-coisa' });

    expect(assinaturaConfere(adulterado, assinatura, SEGREDO)).toBe(false);
  });

  it('recusa quando não há app secret configurado', () => {
    expect(assinaturaConfere(corpo, assinar(corpo), null)).toBe(false);
  });

  it('recusa cabeçalho ausente ou sem o prefixo sha256', () => {
    expect(assinaturaConfere(corpo, null, SEGREDO)).toBe(false);
    expect(assinaturaConfere(corpo, 'abc123', SEGREDO)).toBe(false);
    expect(assinaturaConfere(corpo, 'sha1=abc123', SEGREDO)).toBe(false);
  });

  it('recusa hex inválido sem estourar', () => {
    expect(assinaturaConfere(corpo, 'sha256=nao-e-hex', SEGREDO)).toBe(false);
    expect(assinaturaConfere(corpo, 'sha256=abc', SEGREDO)).toBe(false);
    expect(assinaturaConfere(corpo, 'sha256=', SEGREDO)).toBe(false);
  });

  it('é sensível a diferença de espaçamento no corpo', () => {
    // Por isso a rota assina o corpo cru em vez do JSON reserializado.
    const compacto = '{"a":1}';
    const espacado = '{ "a": 1 }';

    expect(assinaturaConfere(espacado, assinar(compacto), SEGREDO)).toBe(false);
  });
});

describe('extração dos status', () => {
  it('achata a estrutura aninhada da Meta', () => {
    const statuses = extrairStatuses({
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [
                  { id: 'wamid.1', status: 'sent' },
                  { id: 'wamid.2', status: 'delivered' }
                ]
              }
            },
            { value: { statuses: [{ id: 'wamid.3', status: 'read' }] } }
          ]
        }
      ]
    });

    expect(statuses.map((evento) => evento.id)).toEqual([
      'wamid.1',
      'wamid.2',
      'wamid.3'
    ]);
  });

  it('devolve lista vazia para corpo sem status', () => {
    expect(extrairStatuses({})).toEqual([]);
    expect(extrairStatuses({ entry: [] })).toEqual([]);
    expect(extrairStatuses({ entry: [{ changes: [{ value: {} }] }] })).toEqual(
      []
    );
  });
});

describe('descrição do erro de entrega', () => {
  it('junta título e mensagem', () => {
    expect(
      descricaoDoErro({
        errors: [
          { title: 'Número inválido', message: 'não existe no WhatsApp' }
        ]
      })
    ).toBe('Número inválido: não existe no WhatsApp');
  });

  it('funciona sem mensagem detalhada', () => {
    expect(descricaoDoErro({ errors: [{ title: 'Bloqueado' }] })).toBe(
      'Bloqueado'
    );
  });

  it('devolve null quando não houve erro', () => {
    expect(descricaoDoErro({ id: 'wamid.1', status: 'delivered' })).toBeNull();
  });
});
