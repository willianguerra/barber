import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import type { EmpresaConfig } from '@/lib/configuracao';
import { enderecoCompleto, nomeExibicao } from '@/lib/configuracao';

/**
 * Templates de email em HTML de tabela.
 *
 * Clientes de email (sobretudo Outlook) ignoram boa parte de flexbox/grid e CSS
 * externo, então o layout usa tabelas e estilos inline — é o que garante que a
 * mensagem chegue legível em qualquer caixa. As cores e a logo vêm de
 * Configurações → Empresa, então o email sai com a identidade da barbearia.
 */

export type DadosAgendamentoEmail = {
  clienteNome: string;
  servico: string;
  profissional: string;
  data: Date;
  duracaoMinutos: number;
  valor: number;
  observacao?: string | null;
  /** Link com token para o cliente gerenciar o agendamento. */
  linkGerenciar?: string | null;
};

function escapar(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function moeda(valor: number, codigo: string) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: codigo
  }).format(valor);
}

function linha(rotulo: string, valor: string) {
  return `
    <tr>
      <td style="padding:8px 0;color:#6b7280;font-size:14px;">${escapar(rotulo)}</td>
      <td style="padding:8px 0;text-align:right;font-size:14px;font-weight:600;color:#111827;">${escapar(valor)}</td>
    </tr>`;
}

function layout({
  empresa,
  titulo,
  saudacao,
  corpo,
  cta
}: {
  empresa: EmpresaConfig;
  titulo: string;
  saudacao: string;
  corpo: string;
  cta?: { texto: string; url: string } | null;
}): string {
  const nome = nomeExibicao(empresa);
  const endereco = enderecoCompleto(empresa);
  const cor = empresa.primaryColor;

  const cabecalho = empresa.logo
    ? `<img src="${escapar(empresa.logo)}" alt="${escapar(nome)}" height="40" style="max-height:40px;display:block;border:0;" />`
    : `<span style="font-size:20px;font-weight:700;color:#111827;">${escapar(nome)}</span>`;

  const botao = cta
    ? `
      <tr>
        <td style="padding:24px 0 8px;">
          <a href="${escapar(cta.url)}"
             style="display:inline-block;background:${escapar(cor)};color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-size:14px;font-weight:600;">
            ${escapar(cta.texto)}
          </a>
        </td>
      </tr>`
    : '';

  const contatos = [empresa.telefone, empresa.whatsapp, empresa.email]
    .filter(Boolean)
    .map((valor) => escapar(String(valor)))
    .join(' · ');

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${escapar(titulo)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f3f4f6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                 style="max-width:560px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
            <tr>
              <td style="padding:24px;border-bottom:1px solid #e5e7eb;">${cabecalho}</td>
            </tr>
            <tr>
              <td style="padding:24px;">
                <h1 style="margin:0 0 8px;font-size:20px;line-height:1.3;color:#111827;">${escapar(titulo)}</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#374151;">${escapar(saudacao)}</p>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
                       style="border-top:1px solid #e5e7eb;border-bottom:1px solid #e5e7eb;margin:8px 0;">
                  ${corpo}
                </table>

                <table role="presentation" cellpadding="0" cellspacing="0">
                  ${botao}
                </table>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 24px 24px;border-top:1px solid #e5e7eb;">
                <p style="margin:0;font-size:12px;line-height:1.6;color:#6b7280;">
                  <strong style="color:#374151;">${escapar(nome)}</strong><br />
                  ${endereco ? `${escapar(endereco)}<br />` : ''}
                  ${contatos}
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function detalhes(dados: DadosAgendamentoEmail, empresa: EmpresaConfig) {
  return [
    linha('Serviço', dados.servico),
    linha('Profissional', dados.profissional),
    linha(
      'Data',
      format(dados.data, "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })
    ),
    linha('Horário', format(dados.data, 'HH:mm')),
    linha('Duração', `${dados.duracaoMinutos} minutos`),
    linha('Valor', moeda(dados.valor, empresa.moeda)),
    dados.observacao ? linha('Observação', dados.observacao) : ''
  ].join('');
}

export type EmailMontado = { assunto: string; html: string; texto: string };

function versaoTexto(
  titulo: string,
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
) {
  return [
    titulo,
    '',
    `Serviço: ${dados.servico}`,
    `Profissional: ${dados.profissional}`,
    `Data: ${format(dados.data, "d 'de' MMMM 'de' yyyy", { locale: ptBR })}`,
    `Horário: ${format(dados.data, 'HH:mm')}`,
    `Duração: ${dados.duracaoMinutos} minutos`,
    `Valor: ${moeda(dados.valor, empresa.moeda)}`,
    dados.linkGerenciar ? `\nGerenciar: ${dados.linkGerenciar}` : '',
    '',
    nomeExibicao(empresa)
  ]
    .filter(Boolean)
    .join('\n');
}

export function emailAgendamentoCriado(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Recebemos seu agendamento!';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}! Seu horário foi registrado. Confira os detalhes abaixo.`,
      corpo: detalhes(dados, empresa),
      cta: dados.linkGerenciar
        ? { texto: 'Ver agendamento', url: dados.linkGerenciar }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

export function emailAgendamentoConfirmado(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Seu horário está confirmado!';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}! Estamos te esperando.`,
      corpo: detalhes(dados, empresa),
      cta: dados.linkGerenciar
        ? { texto: 'Ver agendamento', url: dados.linkGerenciar }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

export function emailAgendamentoReagendado(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Seu horário foi remarcado';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}! Anote o novo horário do seu atendimento.`,
      corpo: detalhes(dados, empresa),
      cta: dados.linkGerenciar
        ? { texto: 'Ver agendamento', url: dados.linkGerenciar }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

export function emailAgendamentoCancelado(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Seu agendamento foi cancelado';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}. O atendimento abaixo foi cancelado. Se quiser, é só marcar um novo horário.`,
      corpo: detalhes(dados, empresa),
      cta: empresa.site
        ? { texto: 'Agendar novamente', url: empresa.site }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

export function emailLembrete(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig,
  horas: 24 | 2
): EmailMontado {
  const titulo =
    horas === 24 ? 'Seu horário é amanhã' : 'Seu horário é daqui a pouco';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}! Passando para lembrar do seu atendimento.`,
      corpo: detalhes(dados, empresa),
      cta: dados.linkGerenciar
        ? { texto: 'Ver agendamento', url: dados.linkGerenciar }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

export function emailPedidoAvaliacao(
  dados: DadosAgendamentoEmail,
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Como foi seu atendimento?';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.clienteNome}! Sua opinião ajuda a gente a melhorar. Leva menos de um minuto.`,
      corpo: [
        linha('Serviço', dados.servico),
        linha('Profissional', dados.profissional),
        linha('Data', format(dados.data, "d 'de' MMMM", { locale: ptBR }))
      ].join(''),
      cta: dados.linkGerenciar
        ? { texto: 'Avaliar atendimento', url: dados.linkGerenciar }
        : null
    }),
    texto: versaoTexto(titulo, dados, empresa)
  };
}

/**
 * Email de redefinição de senha.
 *
 * Diz explicitamente o que fazer se o pedido não foi do próprio usuário — sem
 * essa frase, quem recebe um email inesperado não sabe se precisa agir.
 */
export function emailRecuperacaoSenha(
  dados: { nome: string; link: string; validadeMinutos: number },
  empresa: EmpresaConfig
): EmailMontado {
  const titulo = 'Redefinição de senha';

  return {
    assunto: `${titulo} — ${nomeExibicao(empresa)}`,
    html: layout({
      empresa,
      titulo,
      saudacao: `Olá, ${dados.nome}! Recebemos um pedido para redefinir a senha da sua conta.`,
      corpo: [
        linha('Validade do link', `${dados.validadeMinutos} minutos`),
        linha('Uso', 'Uma única vez')
      ].join(''),
      cta: { texto: 'Criar nova senha', url: dados.link }
    }),
    texto: [
      titulo,
      '',
      `Olá, ${dados.nome}!`,
      'Use o link abaixo para criar uma nova senha:',
      dados.link,
      '',
      `O link vale por ${dados.validadeMinutos} minutos e só pode ser usado uma vez.`,
      'Se não foi você quem pediu, ignore este email — sua senha continua a mesma.',
      '',
      nomeExibicao(empresa)
    ].join('\n')
  };
}
