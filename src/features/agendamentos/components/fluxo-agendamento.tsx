'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { format, setHours, setMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Clock,
  Loader2,
  Scissors,
  Users
} from 'lucide-react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { iniciais } from '@/lib/images';
import { formatarMoeda } from '@/features/overview/types';
import { useHorariosDisponiveis } from '@/hooks/use-horarios-disponiveis';
import { criarAgendamentoPublico } from '@/features/agendamentos/acoes-publicas';
import type { ServicoPublico } from '@/features/agendamentos/queries-publicas';

/**
 * Fluxo público em quatro etapas: serviço → profissional → data e hora →
 * revisão.
 *
 * O fluxo antigo começava pelo profissional, o que obrigava o cliente a saber
 * de antemão quem faz o quê. Aqui a escolha começa pelo que ele quer, e a
 * agenda se ajusta — inclusive deixando o sistema escolher quem atende.
 */

const QUALQUER = 'qualquer';

type Config = {
  permitirEscolherProfissional: boolean;
  permitirQualquerProfissional: boolean;
  permitirAgendamentoSemLogin: boolean;
  exibirPreco: boolean;
  exibirDuracao: boolean;
  mensagemPosConfirmacao: string | null;
};

type Etapa = 1 | 2 | 3 | 4;

const TITULOS: Record<Etapa, string> = {
  1: 'Escolha o serviço',
  2: 'Escolha o profissional',
  3: 'Escolha data e horário',
  4: 'Confirme o agendamento'
};

export function FluxoAgendamento({
  servicos,
  config
}: {
  servicos: ServicoPublico[];
  config: Config;
}) {
  const router = useRouter();
  const { status } = useSession();
  const autenticado = status === 'authenticated';

  const [etapa, setEtapa] = useState<Etapa>(1);
  const [servicoId, setServicoId] = useState<string | null>(null);
  const [profissionalId, setProfissionalId] = useState<string | null>(null);
  const [data, setData] = useState<Date | undefined>();
  const [hora, setHora] = useState<string | undefined>();
  const [observacao, setObservacao] = useState('');
  const [nome, setNome] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);

  const servico = useMemo(
    () => servicos.find((item) => item.id === servicoId) ?? null,
    [servicos, servicoId]
  );

  const profissional = useMemo(
    () =>
      servico?.profissionais.find((item) => item.id === profissionalId) ?? null,
    [servico, profissionalId]
  );

  // A escolha automática só é oferecida quando há mais de um candidato — com
  // um só, "qualquer disponível" e "esta pessoa" são a mesma coisa.
  const ofereceQualquer =
    config.permitirQualquerProfissional &&
    (servico?.profissionais.length ?? 0) > 1;

  const {
    slots,
    carregando: carregandoSlots,
    mensagem: mensagemSlots,
    erro: erroSlots
  } = useHorariosDisponiveis({
    funcionarioId: etapa >= 3 ? (profissionalId ?? undefined) : undefined,
    servicoId: servicoId ?? undefined,
    data
  });

  const porCategoria = useMemo(() => {
    const grupos = new Map<string, { nome: string; itens: ServicoPublico[] }>();

    servicos.forEach((item) => {
      const chave = item.categoria?.id ?? 'sem-categoria';
      const nomeGrupo = item.categoria?.nome ?? 'Outros serviços';
      const grupo = grupos.get(chave) ?? { nome: nomeGrupo, itens: [] };
      grupo.itens.push(item);
      grupos.set(chave, grupo);
    });

    return [...grupos.values()];
  }, [servicos]);

  const escolherServico = (item: ServicoPublico) => {
    setServicoId(item.id);
    setProfissionalId(null);
    setData(undefined);
    setHora(undefined);

    // Um único profissional: não faz sentido perguntar.
    if (item.profissionais.length === 1) {
      setProfissionalId(item.profissionais[0].id);
      setEtapa(3);
      return;
    }

    if (!config.permitirEscolherProfissional && ofereceQualquerPara(item)) {
      setProfissionalId(QUALQUER);
      setEtapa(3);
      return;
    }

    // Chega aqui também na configuração contraditória "não pode escolher" +
    // "não pode qualquer": mostrar a lista é a saída que não trava o cliente,
    // e o servidor recusaria a escolha automática de qualquer forma.
    setEtapa(2);
  };

  function ofereceQualquerPara(item: ServicoPublico) {
    return config.permitirQualquerProfissional && item.profissionais.length > 1;
  }

  const escolherProfissional = (id: string) => {
    setProfissionalId(id);
    setData(undefined);
    setHora(undefined);
    setEtapa(3);
  };

  const voltar = () => {
    setEtapa((atual) => (atual > 1 ? ((atual - 1) as Etapa) : atual));
  };

  const confirmar = async () => {
    if (!servicoId || !profissionalId || !data || !hora) {
      return;
    }

    setEnviando(true);

    try {
      const [h, m] = hora.split(':').map(Number);
      const quando = setMinutes(setHours(data, h), m);

      const resultado = await criarAgendamentoPublico({
        servicoId,
        funcionarioId: profissionalId,
        data: quando.toISOString(),
        observacao: observacao || undefined,
        visitante: autenticado
          ? undefined
          : { nome, telefone, email: email || undefined }
      });

      if (!resultado.ok) {
        toast.error(resultado.erro, { position: 'top-center' });
        return;
      }

      setConcluido(true);
      router.refresh();
    } finally {
      setEnviando(false);
    }
  };

  if (concluido) {
    return (
      <Card className='mx-auto w-full max-w-lg'>
        <CardContent className='flex flex-col items-center gap-4 p-8 text-center'>
          <div className='rounded-full bg-emerald-500/10 p-3'>
            <Check className='size-8 text-emerald-600' />
          </div>
          <h2 className='text-xl font-bold'>Agendamento confirmado!</h2>
          <p className='text-muted-foreground text-sm'>
            {config.mensagemPosConfirmacao ??
              'Enviamos os detalhes e o link para gerenciar seu horário.'}
          </p>
          <Button onClick={() => router.push('/')}>Voltar ao início</Button>
        </CardContent>
      </Card>
    );
  }

  const podeConfirmar =
    Boolean(servicoId && profissionalId && data && hora) &&
    (autenticado || (nome.trim().length >= 2 && telefone.trim().length >= 10));

  return (
    <div className='mx-auto w-full max-w-2xl space-y-4'>
      <ol className='flex items-center gap-2' aria-label='Etapas'>
        {([1, 2, 3, 4] as Etapa[]).map((numero) => (
          <li key={numero} className='flex flex-1 items-center gap-2'>
            <span
              aria-current={etapa === numero ? 'step' : undefined}
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                numero < etapa
                  ? 'bg-primary text-primary-foreground'
                  : numero === etapa
                    ? 'border-primary text-primary border-2'
                    : 'bg-muted text-muted-foreground'
              )}
            >
              {numero < etapa ? <Check className='size-3.5' /> : numero}
            </span>
            {numero < 4 ? (
              <span
                className={cn(
                  'h-0.5 flex-1',
                  numero < etapa ? 'bg-primary' : 'bg-muted'
                )}
              />
            ) : null}
          </li>
        ))}
      </ol>

      <Card>
        <CardContent className='space-y-4 p-5'>
          <div className='flex items-center justify-between gap-3'>
            <h1 className='text-lg font-bold'>{TITULOS[etapa]}</h1>
            {etapa > 1 ? (
              <Button variant='ghost' size='sm' onClick={voltar}>
                <ArrowLeft className='mr-1 size-4' />
                Voltar
              </Button>
            ) : null}
          </div>

          {etapa === 1 ? (
            <div className='space-y-5'>
              {porCategoria.map((grupo) => (
                <div key={grupo.nome} className='space-y-2'>
                  <p className='text-muted-foreground text-xs font-semibold tracking-wide uppercase'>
                    {grupo.nome}
                  </p>
                  <div className='grid gap-2'>
                    {grupo.itens.map((item) => (
                      <button
                        key={item.id}
                        type='button'
                        onClick={() => escolherServico(item)}
                        className='hover:bg-accent focus-visible:ring-ring flex items-center justify-between gap-3 rounded-lg border p-3 text-left focus-visible:ring-2 focus-visible:outline-none'
                      >
                        <div className='min-w-0'>
                          <p className='font-medium'>{item.nome}</p>
                          {item.descricao ? (
                            <p className='text-muted-foreground line-clamp-1 text-sm'>
                              {item.descricao}
                            </p>
                          ) : null}
                          <div className='text-muted-foreground mt-1 flex gap-3 text-xs'>
                            {config.exibirDuracao ? (
                              <span className='flex items-center gap-1'>
                                <Clock className='size-3' />
                                {item.duracao} min
                              </span>
                            ) : null}
                            <span className='flex items-center gap-1'>
                              <Users className='size-3' />
                              {item.profissionais.length}{' '}
                              {item.profissionais.length === 1
                                ? 'profissional'
                                : 'profissionais'}
                            </span>
                          </div>
                        </div>
                        {config.exibirPreco ? (
                          <span className='shrink-0 font-semibold'>
                            {formatarMoeda(item.preco)}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {etapa === 2 && servico ? (
            <div className='grid gap-2'>
              {ofereceQualquer ? (
                <button
                  type='button'
                  onClick={() => escolherProfissional(QUALQUER)}
                  className='hover:bg-accent focus-visible:ring-ring flex items-center gap-3 rounded-lg border p-3 text-left focus-visible:ring-2 focus-visible:outline-none'
                >
                  <div className='bg-primary/10 rounded-full p-2'>
                    <Users className='text-primary size-5' />
                  </div>
                  <div>
                    <p className='font-medium'>Qualquer profissional</p>
                    <p className='text-muted-foreground text-sm'>
                      Mostra todos os horários livres da equipe
                    </p>
                  </div>
                </button>
              ) : null}

              {servico.profissionais.map((pessoa) => (
                <button
                  key={pessoa.id}
                  type='button'
                  onClick={() => escolherProfissional(pessoa.id)}
                  className='hover:bg-accent focus-visible:ring-ring flex items-center gap-3 rounded-lg border p-3 text-left focus-visible:ring-2 focus-visible:outline-none'
                >
                  <Avatar className='size-10'>
                    <AvatarImage src={pessoa.foto ?? undefined} />
                    <AvatarFallback>{iniciais(pessoa.nome)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className='font-medium'>{pessoa.nome}</p>
                    {pessoa.cargo ? (
                      <p className='text-muted-foreground text-sm'>
                        {pessoa.cargo}
                      </p>
                    ) : null}
                  </div>
                </button>
              ))}
            </div>
          ) : null}

          {etapa === 3 ? (
            <div className='space-y-4'>
              <Calendar
                mode='single'
                selected={data}
                onSelect={(escolhida) => {
                  setData(escolhida);
                  setHora(undefined);
                }}
                locale={ptBR}
                fromDate={new Date()}
                className='mx-auto'
              />

              {data ? (
                <div className='space-y-2'>
                  <p className='text-sm font-medium'>Horários disponíveis</p>

                  {carregandoSlots ? (
                    <div className='flex flex-wrap gap-2'>
                      {Array.from({ length: 8 }).map((_, indice) => (
                        <Skeleton key={indice} className='h-9 w-16' />
                      ))}
                    </div>
                  ) : (erroSlots ?? mensagemSlots) ? (
                    <p className='text-muted-foreground text-sm'>
                      {erroSlots ?? mensagemSlots}
                    </p>
                  ) : (
                    <div className='flex flex-wrap gap-2'>
                      {slots.map((slot) => (
                        <Button
                          key={slot}
                          size='sm'
                          variant={hora === slot ? 'default' : 'outline'}
                          onClick={() => setHora(slot)}
                        >
                          {slot}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ) : null}

              <Button
                className='w-full'
                disabled={!data || !hora}
                onClick={() => setEtapa(4)}
              >
                Continuar
              </Button>
            </div>
          ) : null}

          {etapa === 4 && servico && data && hora ? (
            <div className='space-y-4'>
              <dl className='space-y-2 rounded-lg border p-4 text-sm'>
                <div className='flex items-center justify-between'>
                  <dt className='text-muted-foreground flex items-center gap-2'>
                    <Scissors className='size-4' />
                    Serviço
                  </dt>
                  <dd className='font-medium'>{servico.nome}</dd>
                </div>
                <div className='flex items-center justify-between'>
                  <dt className='text-muted-foreground flex items-center gap-2'>
                    <Users className='size-4' />
                    Profissional
                  </dt>
                  <dd className='font-medium'>
                    {profissional ? (
                      profissional.nome
                    ) : (
                      <Badge variant='secondary'>Quem estiver disponível</Badge>
                    )}
                  </dd>
                </div>
                <div className='flex items-center justify-between'>
                  <dt className='text-muted-foreground flex items-center gap-2'>
                    <CalendarDays className='size-4' />
                    Quando
                  </dt>
                  <dd className='font-medium capitalize'>
                    {format(data, "dd 'de' MMMM", { locale: ptBR })} às {hora}
                  </dd>
                </div>
                {config.exibirPreco ? (
                  <div className='flex items-center justify-between border-t pt-2'>
                    <dt className='text-muted-foreground'>Valor</dt>
                    <dd className='font-semibold'>
                      {formatarMoeda(servico.preco)}
                    </dd>
                  </div>
                ) : null}
              </dl>

              {!autenticado ? (
                config.permitirAgendamentoSemLogin ? (
                  <div className='space-y-3'>
                    <p className='text-sm font-medium'>Seus dados</p>

                    <div className='space-y-2'>
                      <Label htmlFor='nome'>Nome</Label>
                      <Input
                        id='nome'
                        value={nome}
                        onChange={(evento) => setNome(evento.target.value)}
                        placeholder='Como devemos te chamar'
                        autoComplete='name'
                      />
                    </div>

                    <div className='space-y-2'>
                      <Label htmlFor='telefone'>Telefone com DDD</Label>
                      <Input
                        id='telefone'
                        value={telefone}
                        onChange={(evento) => setTelefone(evento.target.value)}
                        placeholder='(11) 99999-9999'
                        inputMode='tel'
                        autoComplete='tel'
                      />
                      <p className='text-muted-foreground text-xs'>
                        Usamos o telefone para confirmar e localizar seu
                        agendamento.
                      </p>
                    </div>

                    <div className='space-y-2'>
                      <Label htmlFor='email'>Email (opcional)</Label>
                      <Input
                        id='email'
                        type='email'
                        value={email}
                        onChange={(evento) => setEmail(evento.target.value)}
                        placeholder='Para receber a confirmação'
                        autoComplete='email'
                      />
                    </div>
                  </div>
                ) : (
                  <p className='text-muted-foreground rounded-lg border border-dashed p-4 text-sm'>
                    É preciso entrar na sua conta para concluir o agendamento.
                  </p>
                )
              ) : null}

              <div className='space-y-2'>
                <Label htmlFor='observacao'>Observação (opcional)</Label>
                <Textarea
                  id='observacao'
                  value={observacao}
                  onChange={(evento) => setObservacao(evento.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder='Algo que o profissional deva saber?'
                />
              </div>

              <Button
                className='w-full'
                onClick={confirmar}
                disabled={!podeConfirmar || enviando}
              >
                {enviando ? (
                  <Loader2 className='mr-2 size-4 animate-spin' />
                ) : null}
                Confirmar agendamento
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
