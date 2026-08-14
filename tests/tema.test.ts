import { describe, expect, it } from 'vitest';

import {
  cssDoTemaPreview,
  foregroundPara,
  hexParaHsl,
  hslParaCss,
  luminanciaRelativa
} from '@/lib/theme';

describe('conversão de cores', () => {
  it('converte hex para HSL', () => {
    expect(hexParaHsl('#ffffff')).toEqual({ h: 0, s: 0, l: 100 });
    expect(hexParaHsl('#000000')).toEqual({ h: 0, s: 0, l: 0 });
    expect(hexParaHsl('#ff0000')).toEqual({ h: 0, s: 100, l: 50 });
    expect(hexParaHsl('#00ff00')).toEqual({ h: 120, s: 100, l: 50 });
    expect(hexParaHsl('#0000ff')).toEqual({ h: 240, s: 100, l: 50 });
  });

  it('aceita hex curto e sem cerquilha', () => {
    expect(hexParaHsl('#f00')).toEqual(hexParaHsl('#ff0000'));
    expect(hexParaHsl('ff0000')).toEqual(hexParaHsl('#ff0000'));
  });

  it('devolve null para valores inválidos', () => {
    expect(hexParaHsl('nao-e-cor')).toBeNull();
    expect(hexParaHsl('#12345')).toBeNull();
    expect(hexParaHsl('')).toBeNull();
  });

  it('formata no padrão que as CSS variables do shadcn esperam', () => {
    expect(hslParaCss({ h: 253, s: 91, l: 58 })).toBe('253 91% 58%');
  });
});

describe('contraste do texto sobre a cor configurada', () => {
  it('usa texto escuro sobre fundo claro', () => {
    expect(foregroundPara('#ffffff').l).toBe(4);
    expect(foregroundPara('#fde047').l).toBe(4);
  });

  it('usa texto claro sobre fundo escuro', () => {
    expect(foregroundPara('#000000').l).toBe(100);
    expect(foregroundPara('#1e1b2e').l).toBe(100);
  });

  it('escolhe a opção de maior contraste para a cor padrão', () => {
    // Roxo médio: branco contrasta mais que preto.
    expect(foregroundPara('#7c3aed').l).toBe(100);
  });

  it('ordena a luminância como esperado', () => {
    expect(luminanciaRelativa('#000000')).toBeLessThan(
      luminanciaRelativa('#7c3aed')
    );
    expect(luminanciaRelativa('#7c3aed')).toBeLessThan(
      luminanciaRelativa('#ffffff')
    );
  });
});

describe('CSS gerado', () => {
  const opcoes = {
    primaryColor: '#7c3aed',
    secondaryColor: '#1e1b2e',
    accentColor: '#a78bfa',
    borderRadius: '0.5rem'
  };

  it('escopa a prévia para não repintar o painel', () => {
    const css = cssDoTemaPreview(opcoes);

    expect(css.startsWith('[data-tema-preview]{')).toBe(true);
    expect(css).not.toContain(':root');
  });

  it('emite as variáveis principais do tema', () => {
    const css = cssDoTemaPreview(opcoes);

    expect(css).toContain('--primary:');
    expect(css).toContain('--primary-foreground:');
    expect(css).toContain('--secondary:');
    expect(css).toContain('--accent:');
    expect(css).toContain('--radius: 0.5rem;');
  });

  it('ignora raio fora da lista permitida', () => {
    const css = cssDoTemaPreview({ ...opcoes, borderRadius: '9999px' });

    expect(css).not.toContain('--radius');
  });

  it('não deixa passar conteúdo arbitrário para a folha de estilo', () => {
    // Mesmo que um valor inválido chegue ao banco, ele não vira CSS: as cores
    // passam por parse numérico e são reserializadas.
    const css = cssDoTemaPreview({
      ...opcoes,
      primaryColor: '#000; } body { display:none } .x {'
    });

    expect(css).not.toContain('display:none');
    expect(css).not.toContain('body');
  });
});
