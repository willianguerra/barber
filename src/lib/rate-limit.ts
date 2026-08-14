import { logger } from '@/lib/logger';

/**
 * Rate limiting com abstração de armazenamento.
 *
 * O padrão é uma janela deslizante em memória — suficiente para uma instalação
 * de barbearia rodando em um processo. **Em serverless com várias instâncias
 * (Vercel), a contagem é por instância**, então o limite efetivo é maior que o
 * configurado. Para limite exato, defina `UPSTASH_REDIS_REST_URL` e
 * `UPSTASH_REDIS_REST_TOKEN` e o armazenamento passa a ser o Redis.
 *
 * A abstração existe justamente para essa troca não vazar para as rotas.
 */

export type ResultadoRateLimit = {
  permitido: boolean;
  restante: number;
  resetarEm: number;
};

export interface RateLimitStore {
  incrementar(
    chave: string,
    janelaMs: number
  ): Promise<{ contagem: number; expiraEm: number }>;
}

class MemoryStore implements RateLimitStore {
  private readonly registros = new Map<
    string,
    { contagem: number; expiraEm: number }
  >();

  async incrementar(chave: string, janelaMs: number) {
    const agora = Date.now();
    const atual = this.registros.get(chave);

    if (!atual || atual.expiraEm <= agora) {
      const novo = { contagem: 1, expiraEm: agora + janelaMs };
      this.registros.set(chave, novo);
      this.limparExpirados(agora);
      return novo;
    }

    atual.contagem += 1;
    return atual;
  }

  /** Evita que o mapa cresça indefinidamente em processos longos. */
  private limparExpirados(agora: number) {
    if (this.registros.size < 5000) {
      return;
    }

    this.registros.forEach((registro, chave) => {
      if (registro.expiraEm <= agora) {
        this.registros.delete(chave);
      }
    });
  }
}

class UpstashStore implements RateLimitStore {
  constructor(
    private readonly url: string,
    private readonly token: string
  ) {}

  async incrementar(chave: string, janelaMs: number) {
    const agora = Date.now();
    const segundos = Math.ceil(janelaMs / 1000);

    try {
      // INCR + EXPIRE em pipeline: uma viagem de rede por verificação.
      const resposta = await fetch(`${this.url}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify([
          ['INCR', chave],
          ['EXPIRE', chave, String(segundos), 'NX']
        ]),
        cache: 'no-store'
      });

      if (!resposta.ok) {
        throw new Error(`Upstash respondeu ${resposta.status}`);
      }

      const resultado = (await resposta.json()) as { result: number }[];
      const contagem = Number(resultado[0]?.result ?? 1);

      return { contagem, expiraEm: agora + janelaMs };
    } catch (erro) {
      // Se o Redis cair, não bloqueamos a barbearia inteira: registra e libera.
      logger.error('Falha no rate limit via Upstash — liberando a requisição', {
        integration: 'upstash',
        erro
      });
      return { contagem: 1, expiraEm: agora + janelaMs };
    }
  }
}

let store: RateLimitStore | null = null;

function obterStore(): RateLimitStore {
  if (store) {
    return store;
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  store = url && token ? new UpstashStore(url, token) : new MemoryStore();

  return store;
}

export type RegraRateLimit = {
  /** Identificador da regra; entra na chave para não misturar contadores. */
  nome: string;
  limite: number;
  janelaMs: number;
};

export const REGRAS = {
  login: { nome: 'login', limite: 10, janelaMs: 5 * 60_000 },
  cadastro: { nome: 'cadastro', limite: 5, janelaMs: 60 * 60_000 },
  agendamentoPublico: {
    nome: 'agendamento-publico',
    limite: 10,
    janelaMs: 60 * 60_000
  },
  consultaHorarios: {
    nome: 'consulta-horarios',
    limite: 120,
    janelaMs: 60_000
  },
  cancelamento: { nome: 'cancelamento', limite: 20, janelaMs: 60 * 60_000 },
  avaliacao: { nome: 'avaliacao', limite: 10, janelaMs: 60 * 60_000 },
  reagendamento: { nome: 'reagendamento', limite: 20, janelaMs: 60 * 60_000 },
  recuperarSenha: { nome: 'recuperar-senha', limite: 5, janelaMs: 60 * 60_000 }
} as const satisfies Record<string, RegraRateLimit>;

export async function verificarRateLimit(
  regra: RegraRateLimit,
  identificador: string
): Promise<ResultadoRateLimit> {
  const chave = `rl:${regra.nome}:${identificador}`;
  const { contagem, expiraEm } = await obterStore().incrementar(
    chave,
    regra.janelaMs
  );

  return {
    permitido: contagem <= regra.limite,
    restante: Math.max(0, regra.limite - contagem),
    resetarEm: expiraEm
  };
}

/**
 * IP do cliente a partir dos cabeçalhos de proxy.
 *
 * Só é confiável atrás de um proxy que sobrescreve esses cabeçalhos (Vercel,
 * Cloudflare). Em outros ambientes, um cliente pode forjá-los — por isso o
 * rate limit é uma camada de proteção, não a autorização.
 */
export function ipDosHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }

  return (
    headers.get('x-real-ip') ??
    headers.get('cf-connecting-ip') ??
    'desconhecido'
  );
}

export function ipDaRequisicao(req: Request): string {
  return ipDosHeaders(req.headers);
}

export function respostaRateLimit(resultado: ResultadoRateLimit) {
  const segundos = Math.max(
    1,
    Math.ceil((resultado.resetarEm - Date.now()) / 1000)
  );

  return new Response(
    JSON.stringify({
      error: 'Muitas tentativas. Aguarde um momento e tente novamente.'
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(segundos)
      }
    }
  );
}
