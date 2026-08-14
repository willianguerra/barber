import type { EmpresaConfig } from '@/lib/configuracao';

/**
 * As cores da barbearia são guardadas como hex (`#7c3aed`) porque é o formato
 * que o `<input type="color">` fala. O tema, porém, é montado sobre CSS
 * variables no formato `H S% L%` — é assim que o shadcn/ui compõe cores
 * (`hsl(var(--primary) / 0.5)`). Este módulo faz a ponte entre os dois.
 */

export type Hsl = { h: number; s: number; l: number };

const HEX_CURTO = /^#?([\da-f])([\da-f])([\da-f])$/i;
const HEX_LONGO = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;

export function hexParaRgb(
  hex: string
): { r: number; g: number; b: number } | null {
  const valor = hex.trim();

  const curto = valor.match(HEX_CURTO);
  if (curto) {
    return {
      r: parseInt(curto[1] + curto[1], 16),
      g: parseInt(curto[2] + curto[2], 16),
      b: parseInt(curto[3] + curto[3], 16)
    };
  }

  const longo = valor.match(HEX_LONGO);
  if (longo) {
    return {
      r: parseInt(longo[1], 16),
      g: parseInt(longo[2], 16),
      b: parseInt(longo[3], 16)
    };
  }

  return null;
}

export function hexParaHsl(hex: string): Hsl | null {
  const rgb = hexParaRgb(hex);

  if (!rgb) {
    return null;
  }

  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;

  if (delta !== 0) {
    s = delta / (1 - Math.abs(2 * l - 1));

    switch (max) {
      case r:
        h = ((g - b) / delta) % 6;
        break;
      case g:
        h = (b - r) / delta + 2;
        break;
      default:
        h = (r - g) / delta + 4;
    }

    h *= 60;

    if (h < 0) {
      h += 360;
    }
  }

  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100)
  };
}

/** Formata para o valor que as CSS variables do shadcn esperam. */
export function hslParaCss(hsl: Hsl): string {
  return `${hsl.h} ${hsl.s}% ${hsl.l}%`;
}

/**
 * Luminância relativa (WCAG 2.1). Usada para decidir se o texto sobre uma cor
 * deve ser claro ou escuro.
 */
export function luminanciaRelativa(hex: string): number {
  const rgb = hexParaRgb(hex);

  if (!rgb) {
    return 0;
  }

  const canal = (valor: number) => {
    const c = valor / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };

  return 0.2126 * canal(rgb.r) + 0.7152 * canal(rgb.g) + 0.0722 * canal(rgb.b);
}

/**
 * Escolhe preto ou branco como cor de texto sobre `hex`, pegando o que tiver
 * maior contraste. Evita botão roxo com texto roxo-claro ilegível.
 */
export function foregroundPara(hex: string): Hsl {
  const luminancia = luminanciaRelativa(hex);
  const contrasteComBranco = 1.05 / (luminancia + 0.05);
  const contrasteComPreto = (luminancia + 0.05) / 0.05;

  return contrasteComBranco >= contrasteComPreto
    ? { h: 0, s: 0, l: 100 }
    : { h: 0, s: 0, l: 4 };
}

type VariavelTema = { nome: string; valor: string };

function variaveisDeCor(
  prefixo: string,
  hex: string | null | undefined
): VariavelTema[] {
  if (!hex) {
    return [];
  }

  const hsl = hexParaHsl(hex);

  if (!hsl) {
    return [];
  }

  return [
    { nome: `--${prefixo}`, valor: hslParaCss(hsl) },
    { nome: `--${prefixo}-foreground`, valor: hslParaCss(foregroundPara(hex)) }
  ];
}

const RAIOS_PERMITIDOS = new Set([
  '0rem',
  '0.25rem',
  '0.5rem',
  '0.75rem',
  '1rem',
  '1.5rem'
]);

export type OpcoesTema = {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  borderRadius: string;
};

/**
 * Monta as declarações CSS que sobrescrevem o tema com as cores da empresa.
 *
 * Todos os valores passam por parse numérico e são re-serializados antes de
 * entrar no CSS — nada do que o usuário digita chega literalmente à folha de
 * estilo, então não há como injetar conteúdo arbitrário por aqui.
 */
function declaracoesDoTema(opcoes: OpcoesTema): string {
  const variaveis: VariavelTema[] = [
    ...variaveisDeCor('primary', opcoes.primaryColor),
    ...variaveisDeCor('secondary', opcoes.secondaryColor),
    ...variaveisDeCor('accent', opcoes.accentColor)
  ];

  const primaria = hexParaHsl(opcoes.primaryColor);

  if (primaria) {
    // O anel de foco e o item ativo do sidebar seguem a cor principal.
    variaveis.push(
      { nome: '--ring', valor: hslParaCss(primaria) },
      { nome: '--sidebar-primary', valor: hslParaCss(primaria) },
      {
        nome: '--sidebar-primary-foreground',
        valor: hslParaCss(foregroundPara(opcoes.primaryColor))
      },
      { nome: '--chart-1', valor: hslParaCss(primaria) }
    );
  }

  if (RAIOS_PERMITIDOS.has(opcoes.borderRadius)) {
    variaveis.push({ nome: '--radius', valor: opcoes.borderRadius });
  }

  return variaveis.map(({ nome, valor }) => `${nome}: ${valor};`).join('');
}

/**
 * CSS global do tema, injetado em um `<style>` no `<head>`. Vem depois do
 * `globals.css`, então vence por ordem de cascata sem precisar de `!important`.
 */
export function cssDoTema(empresa: EmpresaConfig): string {
  const declaracoes = declaracoesDoTema(empresa);

  return declaracoes ? `:root,.dark{${declaracoes}}` : '';
}

/**
 * Mesma geração, mas escopada a um contêiner — usada pela prévia da tela de
 * Aparência, para experimentar cores sem repintar o painel inteiro.
 */
export function cssDoTemaPreview(opcoes: OpcoesTema): string {
  const declaracoes = declaracoesDoTema(opcoes);

  return declaracoes ? `[data-tema-preview]{${declaracoes}}` : '';
}

/** Modo de tema salvo no banco → valor que o `next-themes` entende. */
export function themeModeParaNextThemes(
  modo: EmpresaConfig['themeMode']
): 'light' | 'dark' | 'system' {
  switch (modo) {
    case 'claro':
      return 'light';
    case 'escuro':
      return 'dark';
    default:
      return 'system';
  }
}
