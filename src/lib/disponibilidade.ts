import { addMinutes, startOfDay } from 'date-fns';
import { AgendamentoStatus, Prisma } from '@prisma/client';

import prisma from '@/lib/prisma';
import { ACTIVE_AGENDAMENTO_STATUSES } from '@/lib/agendamentos';
import {
  getConfiguracaoAgendamento,
  getHorariosFuncionamento
} from '@/lib/configuracao';

/**
 * Motor de disponibilidade.
 *
 * Antes, os horários vinham de uma lista fixa 09:00→21:00 gerada no navegador,
 * que ignorava a duração do serviço, os bloqueios e a jornada do profissional.
 * Aqui a grade é calculada no servidor a partir de, nesta ordem:
 *
 *   1. horário de funcionamento do estabelecimento;
 *   2. disponibilidade do profissional (nunca mais ampla que a da barbearia);
 *   3. duração do serviço + intervalo de limpeza depois dele;
 *   4. bloqueios (folga, férias, feriado do estabelecimento);
 *   5. agendamentos já existentes;
 *   6. ocupações vindas do Google Agenda;
 *   7. antecedência mínima e janela máxima futura.
 *
 * Um slot só é oferecido se o atendimento **inteiro** couber — verificar apenas
 * o horário de início era o furo da implementação anterior: um corte de 60 min
 * às 17:30 aparecia mesmo com a barbearia fechando às 18:00.
 */

export type Intervalo = { inicio: Date; fim: Date };

/**
 * Valor que o fluxo público envia no lugar de um id quando o cliente aceita
 * ser atendido por quem estiver livre.
 */
export const QUALQUER_PROFISSIONAL = 'qualquer';

type DisponibilidadeDoDia = { inicio: string; fim: string };

export type OpcoesSlots = {
  funcionarioId: string;
  /** Duração do atendimento em minutos. */
  duracaoMinutos: number;
  /** Tempo de limpeza/preparo após o atendimento. */
  intervaloAposMinutos?: number;
  dia: Date;
  /** Ocupações externas (Google Agenda). */
  ocupacoesExternas?: Intervalo[];
  /** Ignora um agendamento — usado no reagendamento. */
  ignorarAgendamentoId?: string;
  agora?: Date;
};

/** Converte "HH:MM" em minutos desde a meia-noite. */
export function horaParaMinutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number);
  return h * 60 + m;
}

export function minutosParaHora(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Dois intervalos se sobrepõem? Semi-aberto: [início, fim). */
export function sobrepoe(a: Intervalo, b: Intervalo): boolean {
  return a.inicio < b.fim && b.inicio < a.fim;
}

/**
 * Interseção de duas listas de janelas (em minutos do dia).
 *
 * É assim que "o profissional nunca tem horário mais amplo que a barbearia"
 * deixa de ser uma regra escrita na documentação e passa a ser estrutural.
 */
export function intersectarJanelas(
  a: { inicio: number; fim: number }[],
  b: { inicio: number; fim: number }[]
): { inicio: number; fim: number }[] {
  const resultado: { inicio: number; fim: number }[] = [];

  a.forEach((janelaA) => {
    b.forEach((janelaB) => {
      const inicio = Math.max(janelaA.inicio, janelaB.inicio);
      const fim = Math.min(janelaA.fim, janelaB.fim);

      if (inicio < fim) {
        resultado.push({ inicio, fim });
      }
    });
  });

  return resultado.sort((x, y) => x.inicio - y.inicio);
}

export type ResultadoSlots = {
  slots: string[];
  /** Por que não há horários — usado para dar uma mensagem útil ao cliente. */
  motivo:
    | null
    | 'estabelecimento_fechado'
    | 'profissional_sem_jornada'
    | 'fora_da_janela'
    | 'sem_horario_livre';
};

/**
 * Horários livres de um profissional em um dia, no formato "HH:MM".
 */
export async function calcularSlotsDisponiveis(
  opcoes: OpcoesSlots
): Promise<ResultadoSlots> {
  const {
    funcionarioId,
    duracaoMinutos,
    intervaloAposMinutos = 0,
    dia,
    ocupacoesExternas = [],
    ignorarAgendamentoId,
    agora = new Date()
  } = opcoes;

  const config = await getConfiguracaoAgendamento();
  const inicioDoDia = startOfDay(dia);
  const fimDoDia = addMinutes(inicioDoDia, 24 * 60);

  // Janela máxima futura: nada além de N dias a partir de hoje.
  const limiteFuturo = addMinutes(
    startOfDay(agora),
    (config.janelaMaximaDias + 1) * 24 * 60
  );

  if (inicioDoDia >= limiteFuturo || fimDoDia <= startOfDay(agora)) {
    return { slots: [], motivo: 'fora_da_janela' };
  }

  const diaSemana = inicioDoDia.getDay();

  const [horariosEmpresa, disponibilidades, agendamentos, bloqueios] =
    await Promise.all([
      getHorariosFuncionamento(),
      prisma.disponibilidade.findMany({
        where: { funcionarioId, diaSemana }
      }),
      prisma.agendamento.findMany({
        where: {
          funcionarioId,
          status: { in: [...ACTIVE_AGENDAMENTO_STATUSES] },
          data: { lt: fimDoDia },
          fim: { gt: inicioDoDia },
          ...(ignorarAgendamentoId ? { id: { not: ignorarAgendamentoId } } : {})
        },
        select: { data: true, fim: true, intervaloApos: true }
      }),
      prisma.bloqueioAgenda.findMany({
        where: {
          // `null` = bloqueio do estabelecimento inteiro (feriado).
          OR: [{ funcionarioId }, { funcionarioId: null }],
          inicio: { lt: fimDoDia },
          fim: { gt: inicioDoDia }
        },
        select: { inicio: true, fim: true }
      })
    ]);

  const janelasEmpresa = horariosEmpresa
    .filter((horario) => horario.diaSemana === diaSemana)
    .map((horario) => ({
      inicio: horaParaMinutos(horario.inicio),
      fim: horaParaMinutos(horario.fim)
    }));

  if (janelasEmpresa.length === 0) {
    return { slots: [], motivo: 'estabelecimento_fechado' };
  }

  // Sem jornada cadastrada, o profissional herda o horário da barbearia — isso
  // mantém o sistema utilizável logo depois da instalação, antes de alguém
  // preencher a agenda de cada um.
  const janelasProfissional: { inicio: number; fim: number }[] =
    disponibilidades.length > 0
      ? disponibilidades.map((d: DisponibilidadeDoDia) => ({
          inicio: horaParaMinutos(d.inicio),
          fim: horaParaMinutos(d.fim)
        }))
      : janelasEmpresa;

  const janelas = intersectarJanelas(janelasEmpresa, janelasProfissional);

  if (janelas.length === 0) {
    return { slots: [], motivo: 'profissional_sem_jornada' };
  }

  // Ocupações: agendamentos (incluindo o intervalo de limpeza deles),
  // bloqueios e compromissos do Google.
  const ocupacoes: Intervalo[] = [
    ...agendamentos.map((agendamento) => ({
      inicio: agendamento.data,
      fim: addMinutes(agendamento.fim, agendamento.intervaloApos)
    })),
    ...bloqueios.map((bloqueio) => ({
      inicio: bloqueio.inicio,
      fim: bloqueio.fim
    })),
    ...ocupacoesExternas
  ];

  const antecedenciaMinima = addMinutes(agora, config.antecedenciaMinimaMin);
  const passo = config.intervaloSlotsMinutos;
  const duracaoTotal = duracaoMinutos + intervaloAposMinutos;

  const slots: string[] = [];

  janelas.forEach((janela) => {
    // O atendimento precisa terminar dentro da janela — por isso o limite do
    // laço desconta a duração em vez de ir até o fim do expediente.
    for (
      let minuto = janela.inicio;
      minuto + duracaoMinutos <= janela.fim;
      minuto += passo
    ) {
      const inicio = addMinutes(inicioDoDia, minuto);

      if (inicio < antecedenciaMinima) {
        continue;
      }

      const candidato: Intervalo = {
        inicio,
        fim: addMinutes(inicio, duracaoTotal)
      };

      const conflita = ocupacoes.some((ocupacao) =>
        sobrepoe(candidato, ocupacao)
      );

      if (!conflita) {
        slots.push(minutosParaHora(minuto));
      }
    }
  });

  // Janelas podem se sobrepor após a interseção; garante ordem e unicidade.
  const unicos = Array.from(new Set(slots)).sort();

  return {
    slots: unicos,
    motivo: unicos.length === 0 ? 'sem_horario_livre' : null
  };
}

export type ResultadoSlotsAgregados = ResultadoSlots & {
  /** Para cada horário, quais profissionais o têm livre. */
  porSlot: Record<string, string[]>;
};

/**
 * Horários livres considerando **qualquer** profissional habilitado.
 *
 * É o que faz a opção "qualquer profissional disponível" da tela de
 * Configurações ter efeito: em vez de o cliente escolher a pessoa e descobrir
 * que ela não tem vaga, ele escolhe o horário e o sistema resolve quem atende.
 *
 * Chama o cálculo individual por profissional em vez de tentar uma consulta
 * agregada: a lógica de expediente × jornada × bloqueios × duração já está
 * testada ali, e duplicá-la em SQL seria arriscar divergência entre os dois
 * caminhos. Com a escala de uma barbearia (poucos profissionais), o custo é
 * pequeno e previsível.
 */
/**
 * Une os resultados individuais em uma grade só.
 *
 * Separada do acesso ao banco para poder ser testada: é aqui que mora a regra
 * de qual mensagem exibir quando ninguém tem horário. "A barbearia não abre
 * neste dia" só pode ser dita se **todos** os profissionais devolveram esse
 * mesmo motivo — se um está de férias e outro não atende às terças, o motivo
 * comum é apenas "não há horários livres".
 */
export function combinarResultadosPorProfissional(
  resultados: { funcionarioId: string; resultado: ResultadoSlots }[]
): ResultadoSlotsAgregados {
  const porSlot: Record<string, string[]> = {};
  const motivos: NonNullable<ResultadoSlots['motivo']>[] = [];

  resultados.forEach(({ funcionarioId, resultado }) => {
    if (resultado.motivo) {
      motivos.push(resultado.motivo);
    }

    resultado.slots.forEach((slot) => {
      (porSlot[slot] ??= []).push(funcionarioId);
    });
  });

  const slots = Object.keys(porSlot).sort();

  if (slots.length > 0) {
    return { slots, porSlot, motivo: null };
  }

  const todosIguais =
    motivos.length > 0 && motivos.every((motivo) => motivo === motivos[0]);

  return {
    slots: [],
    porSlot,
    motivo: todosIguais ? motivos[0] : 'sem_horario_livre'
  };
}

export async function calcularSlotsQualquerProfissional(params: {
  funcionarioIds: string[];
  duracaoMinutos: number;
  intervaloAposMinutos?: number;
  dia: Date;
  ocupacoesExternasPorFuncionario?: Record<string, Intervalo[]>;
  agora?: Date;
}): Promise<ResultadoSlotsAgregados> {
  const resultados: {
    funcionarioId: string;
    resultado: ResultadoSlots;
  }[] = [];

  for (const funcionarioId of params.funcionarioIds) {
    const resultado = await calcularSlotsDisponiveis({
      funcionarioId,
      duracaoMinutos: params.duracaoMinutos,
      intervaloAposMinutos: params.intervaloAposMinutos,
      dia: params.dia,
      ocupacoesExternas:
        params.ocupacoesExternasPorFuncionario?.[funcionarioId] ?? [],
      agora: params.agora
    });

    resultados.push({ funcionarioId, resultado });
  }

  return combinarResultadosPorProfissional(resultados);
}

export const MENSAGENS_INDISPONIBILIDADE: Record<
  NonNullable<ResultadoSlots['motivo']>,
  string
> = {
  estabelecimento_fechado: 'A barbearia não abre neste dia.',
  profissional_sem_jornada: 'Este profissional não atende neste dia da semana.',
  fora_da_janela: 'Esta data está fora do período disponível para agendamento.',
  sem_horario_livre: 'Não há horários livres nesta data.'
};

type DbClient = typeof prisma | Prisma.TransactionClient;

/**
 * Revalidação final, imediatamente antes de gravar.
 *
 * `assertAgendamentoSlotAvailable` já cuida de conflito com outro agendamento e
 * com bloqueios; esta função cobre o que falta para o horário ser *legítimo*:
 * estar dentro do expediente, respeitar a antecedência mínima e a janela
 * futura. Sem ela, um POST direto na API contornaria as regras que a interface
 * aplica.
 */
export async function assertHorarioDentroDasRegras(
  params: {
    funcionarioId: string;
    inicio: Date;
    duracaoMinutos: number;
    agora?: Date;
    /** Admin/recepção agendam por telefone e podem furar a antecedência. */
    ignorarAntecedencia?: boolean;
  },
  db: DbClient = prisma
): Promise<void> {
  const {
    funcionarioId,
    inicio,
    duracaoMinutos,
    agora = new Date(),
    ignorarAntecedencia = false
  } = params;

  const config = await getConfiguracaoAgendamento();

  if (!ignorarAntecedencia) {
    const minimo = addMinutes(agora, config.antecedenciaMinimaMin);

    if (inicio < minimo) {
      throw new Error(
        `Agendamentos exigem no mínimo ${config.antecedenciaMinimaMin} minutos de antecedência.`
      );
    }

    const limite = addMinutes(
      startOfDay(agora),
      (config.janelaMaximaDias + 1) * 24 * 60
    );

    if (inicio >= limite) {
      throw new Error(
        `Só é possível agendar com até ${config.janelaMaximaDias} dias de antecedência.`
      );
    }
  }

  const diaSemana = inicio.getDay();
  const inicioDoDia = startOfDay(inicio);
  const minutoInicio = Math.round(
    (inicio.getTime() - inicioDoDia.getTime()) / 60000
  );
  const minutoFim = minutoInicio + duracaoMinutos;

  const [horariosEmpresa, disponibilidades] = await Promise.all([
    getHorariosFuncionamento(),
    db.disponibilidade.findMany({ where: { funcionarioId, diaSemana } })
  ]);

  const janelasEmpresa = horariosEmpresa
    .filter((horario) => horario.diaSemana === diaSemana)
    .map((horario) => ({
      inicio: horaParaMinutos(horario.inicio),
      fim: horaParaMinutos(horario.fim)
    }));

  if (janelasEmpresa.length === 0) {
    throw new Error('A barbearia não abre neste dia.');
  }

  const janelasProfissional =
    disponibilidades.length > 0
      ? disponibilidades.map((d: DisponibilidadeDoDia) => ({
          inicio: horaParaMinutos(d.inicio),
          fim: horaParaMinutos(d.fim)
        }))
      : janelasEmpresa;

  const janelas = intersectarJanelas(janelasEmpresa, janelasProfissional);

  const cabe = janelas.some(
    (janela) => minutoInicio >= janela.inicio && minutoFim <= janela.fim
  );

  if (!cabe) {
    throw new Error(
      'O horário escolhido está fora do expediente do profissional.'
    );
  }
}

/** Status considerados "ocupando" a agenda — reexportado por conveniência. */
export const STATUS_OCUPANDO_AGENDA = [
  AgendamentoStatus.PENDENTE,
  AgendamentoStatus.CONFIRMADO
] as const;
