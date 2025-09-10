export const usuarios = [
  {
    id: '1',
    nome: 'João Silva',
    email: 'joao@email.com',
    senha: 'senha123',
    foto: 'https://img.freepik.com/fotos-gratis/homem-de-meia-idade-vestindo-encostado-em-um-fundo-colorido-enferrujado_150588-70.jpg?ga=GA1.1.79303116.1741506894&semt=ais_hybrid',
    telefone: '11987654321',
    criadoEm: new Date('2024-03-09T10:00:00Z')
  },
  {
    id: '2',
    nome: 'Maria Oliveira',
    email: 'maria@email.com',
    senha: 'senha456',
    foto: 'https://img.freepik.com/fotos-gratis/retrato-de-um-mulher-jovem-olhando-camera_23-2148148118.jpg?t=st=1741507030~exp=1741510630~hmac=7a818a8a71fbcb424e9e303fff45b3f75cdf529c0812c08b85dcc9ae6379d3fd&w=740',
    telefone: '11976543210',
    criadoEm: new Date('2024-03-09T10:05:00Z')
  }
];

export const funcionarios = [
  {
    id: '1',
    nome: 'Carlos Mendes',
    foto: 'https://static.wixstatic.com/media/4c82981e961041ae9b1a50b5895e47ae.jpg/v1/fill/w_640,h_760,al_t,q_85,usm_0.66_1.00_0.01,enc_avif,quality_auto/4c82981e961041ae9b1a50b5895e47ae.jpg',
    email: 'carlos@email.com',
    telefone: '11999999999',
    criadoEm: new Date('2024-03-08T09:00:00Z')
  },
  {
    id: '2',
    nome: 'Felipe Santos',
    email: 'felipe@email.com',
    foto: 'https://img.freepik.com/fotos-gratis/barbeiro-fazendo-a-barba-e-contornando-a-barba-de-um-cliente_23-2148985730.jpg',
    telefone: '11988888888',
    criadoEm: new Date('2024-03-08T09:10:00Z')
  }
];

export const servicos = [
  {
    id: '1',
    nome: 'Corte Masculino',
    duracao: 30,
    preco: 40.0,
    criadoEm: new Date('2024-03-07T08:00:00Z')
  },
  {
    id: '2',
    nome: 'Barba Completa',
    duracao: 20,
    preco: 25.0,
    criadoEm: new Date('2024-03-07T08:10:00Z')
  }
];

export const disponibilidades = [
  {
    id: '1',
    funcionarioId: '1',
    diaSemana: 1,
    inicio: '09:00',
    fim: '18:00'
  },
  {
    id: '2',
    funcionarioId: '2',
    diaSemana: 3,
    inicio: '10:00',
    fim: '19:00'
  }
];

export const agendamentos = [
  {
    id: '1',
    usuarioId: '1',
    funcionarioId: '1',
    servicoId: '1',
    data: new Date('2024-03-10T14:00:00Z'),
    status: 'CONFIRMADO'
  },
  {
    id: '2',
    usuarioId: '2',
    funcionarioId: '2',
    servicoId: '2',
    data: new Date('2024-03-11T15:30:00Z'),
    status: 'PENDENTE'
  }
];

export const pagamentos = [
  {
    id: '1',
    agendamentoId: '1',
    valor: 40.0,
    status: 'PAGO'
  },
  {
    id: '2',
    agendamentoId: '2',
    valor: 25.0,
    status: 'PENDENTE'
  }
];

export const avaliacoes = [
  {
    id: '1',
    usuarioId: '1',
    funcionarioId: '1',
    nota: 5,
    comentario: 'Ótimo corte, muito atencioso!'
  },
  {
    id: '2',
    usuarioId: '2',
    funcionarioId: '2',
    nota: 4,
    comentario: 'Bom serviço, mas poderia ser mais rápido.'
  }
];
