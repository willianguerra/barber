'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';

type Estado = {
  slots: string[];
  carregando: boolean;
  mensagem: string | null;
  erro: string | null;
};

const ESTADO_INICIAL: Estado = {
  slots: [],
  carregando: false,
  mensagem: null,
  erro: null
};

/**
 * Busca os horários livres no servidor.
 *
 * A grade não é mais montada no navegador: só o servidor conhece o expediente,
 * a jornada do profissional, os bloqueios e a agenda do Google. O cliente
 * apenas exibe o que recebe.
 */
export function useHorariosDisponiveis({
  funcionarioId,
  servicoId,
  data,
  ignorarAgendamentoId
}: {
  funcionarioId: string | undefined;
  servicoId: string | undefined;
  data: Date | undefined;
  ignorarAgendamentoId?: string;
}): Estado {
  const [estado, setEstado] = useState<Estado>(ESTADO_INICIAL);

  const dataChave = data ? format(data, 'yyyy-MM-dd') : null;

  useEffect(() => {
    if (!funcionarioId || !servicoId || !dataChave) {
      setEstado(ESTADO_INICIAL);
      return;
    }

    // Cancela a busca anterior se o usuário trocar de data rapidamente, para
    // que uma resposta atrasada não sobrescreva a atual.
    const controlador = new AbortController();

    setEstado((atual) => ({ ...atual, carregando: true, erro: null }));

    const parametros = new URLSearchParams({
      funcionarioId,
      servicoId,
      data: dataChave
    });

    if (ignorarAgendamentoId) {
      parametros.set('ignorarAgendamentoId', ignorarAgendamentoId);
    }

    fetch(`/api/disponibilidade?${parametros}`, {
      signal: controlador.signal
    })
      .then(async (resposta) => {
        const corpo = await resposta.json();

        if (!resposta.ok) {
          throw new Error(corpo.error ?? 'Falha ao carregar horários.');
        }

        setEstado({
          slots: corpo.slots ?? [],
          carregando: false,
          mensagem: corpo.mensagem ?? null,
          erro: null
        });
      })
      .catch((erro: unknown) => {
        if (erro instanceof DOMException && erro.name === 'AbortError') {
          return;
        }

        setEstado({
          slots: [],
          carregando: false,
          mensagem: null,
          erro:
            erro instanceof Error
              ? erro.message
              : 'Não foi possível carregar os horários.'
        });
      });

    return () => controlador.abort();
  }, [funcionarioId, servicoId, dataChave, ignorarAgendamentoId]);

  return estado;
}
