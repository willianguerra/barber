-- CreateEnum
CREATE TYPE "TipoBloqueio" AS ENUM ('HORARIO', 'DIA', 'PERIODO', 'FERIAS');

-- CreateEnum
CREATE TYPE "ThemeMode" AS ENUM ('claro', 'escuro', 'sistema');

-- CreateEnum
CREATE TYPE "SyncStatus" AS ENUM ('PENDING', 'SYNCED', 'FAILED', 'NAO_APLICAVEL');

-- CreateEnum
CREATE TYPE "NotificationEvento" AS ENUM ('AGENDAMENTO_CRIADO', 'AGENDAMENTO_CONFIRMADO', 'AGENDAMENTO_REAGENDADO', 'AGENDAMENTO_CANCELADO', 'AGENDAMENTO_CONCLUIDO', 'LEMBRETE_24H', 'LEMBRETE_2H', 'PEDIDO_AVALIACAO');

-- CreateEnum
CREATE TYPE "NotificationCanal" AS ENUM ('EMAIL', 'WHATSAPP');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'PROCESSING', 'SENT', 'FAILED', 'CANCELADO');

-- CreateEnum
CREATE TYPE "TokenAgendamentoAcao" AS ENUM ('GERENCIAR', 'AVALIAR');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "UsuarioRole" ADD VALUE 'recepcao';
ALTER TYPE "UsuarioRole" ADD VALUE 'profissional';

-- AlterTable
ALTER TABLE "Agendamento" ADD COLUMN     "googleCalendarId" TEXT,
ADD COLUMN     "googleEventId" TEXT,
ADD COLUMN     "googleSyncEm" TIMESTAMP(3),
ADD COLUMN     "googleSyncErro" TEXT,
ADD COLUMN     "googleSyncStatus" "SyncStatus" NOT NULL DEFAULT 'NAO_APLICAVEL',
ADD COLUMN     "googleSyncTentativas" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "intervaloApos" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Avaliacao" ADD COLUMN     "publica" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "BloqueioAgenda" ADD COLUMN     "tipo" "TipoBloqueio" NOT NULL DEFAULT 'HORARIO',
ALTER COLUMN "funcionarioId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Funcionario" ADD COLUMN     "bio" TEXT,
ADD COLUMN     "cargo" TEXT,
ADD COLUMN     "comissao" DECIMAL(5,2),
ADD COLUMN     "cor" TEXT NOT NULL DEFAULT 'blue',
ADD COLUMN     "ordem" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "usuarioId" TEXT,
ALTER COLUMN "foto" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Pagamento" ADD COLUMN     "observacao" TEXT,
ADD COLUMN     "registradoPor" TEXT;

-- AlterTable
ALTER TABLE "Servico" ADD COLUMN     "categoriaId" TEXT,
ADD COLUMN     "descricao" TEXT,
ADD COLUMN     "intervaloApos" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "ordem" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN     "observacoes" TEXT,
ADD COLUMN     "whatsapp" TEXT,
ALTER COLUMN "email" DROP NOT NULL,
ALTER COLUMN "senha" DROP NOT NULL,
ALTER COLUMN "foto" DROP NOT NULL;

-- CreateTable
CREATE TABLE "CategoriaServico" (
    "id" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "descricao" TEXT,
    "ordem" INTEGER NOT NULL DEFAULT 0,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CategoriaServico_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HorarioFuncionamento" (
    "id" TEXT NOT NULL,
    "diaSemana" INTEGER NOT NULL,
    "inicio" TEXT NOT NULL,
    "fim" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HorarioFuncionamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TokenAgendamento" (
    "id" TEXT NOT NULL,
    "agendamentoId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "acao" "TokenAgendamentoAcao" NOT NULL DEFAULT 'GERENCIAR',
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TokenAgendamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoEmpresa" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "nome" TEXT NOT NULL DEFAULT 'Minha Barbearia',
    "nomeFantasia" TEXT,
    "descricao" TEXT,
    "telefone" TEXT,
    "whatsapp" TEXT,
    "email" TEXT,
    "endereco" TEXT,
    "numero" TEXT,
    "complemento" TEXT,
    "bairro" TEXT,
    "cidade" TEXT,
    "estado" TEXT,
    "cep" TEXT,
    "instagram" TEXT,
    "site" TEXT,
    "timezone" TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
    "moeda" TEXT NOT NULL DEFAULT 'BRL',
    "logo" TEXT,
    "logoCompacta" TEXT,
    "favicon" TEXT,
    "banner" TEXT,
    "imagemPublica" TEXT,
    "primaryColor" TEXT NOT NULL DEFAULT '#7c3aed',
    "secondaryColor" TEXT NOT NULL DEFAULT '#1e1b2e',
    "accentColor" TEXT NOT NULL DEFAULT '#a78bfa',
    "themeMode" "ThemeMode" NOT NULL DEFAULT 'sistema',
    "borderRadius" TEXT NOT NULL DEFAULT '0.5rem',
    "welcomeMessage" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoEmpresa_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoAgendamento" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "intervaloSlotsMinutos" INTEGER NOT NULL DEFAULT 30,
    "antecedenciaMinimaMin" INTEGER NOT NULL DEFAULT 60,
    "janelaMaximaDias" INTEGER NOT NULL DEFAULT 60,
    "permitirCancelamento" BOOLEAN NOT NULL DEFAULT true,
    "antecedenciaCancelaMin" INTEGER NOT NULL DEFAULT 120,
    "permitirReagendamento" BOOLEAN NOT NULL DEFAULT true,
    "antecedenciaReagendaMin" INTEGER NOT NULL DEFAULT 120,
    "confirmacaoAutomatica" BOOLEAN NOT NULL DEFAULT false,
    "permitirEscolherProfissional" BOOLEAN NOT NULL DEFAULT true,
    "permitirQualquerProfissional" BOOLEAN NOT NULL DEFAULT true,
    "permitirAgendamentoSemLogin" BOOLEAN NOT NULL DEFAULT true,
    "exibirPreco" BOOLEAN NOT NULL DEFAULT true,
    "exibirDuracao" BOOLEAN NOT NULL DEFAULT true,
    "exibirAvaliacoesPublicas" BOOLEAN NOT NULL DEFAULT true,
    "mensagemPosConfirmacao" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoAgendamento_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoNotificacao" (
    "id" TEXT NOT NULL,
    "evento" "NotificationEvento" NOT NULL,
    "canal" "NotificationCanal" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT false,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoNotificacao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "IntegracaoGoogleCalendar" (
    "id" TEXT NOT NULL,
    "funcionarioId" TEXT NOT NULL,
    "googleEmail" TEXT NOT NULL,
    "accessToken" TEXT NOT NULL,
    "refreshToken" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "calendarId" TEXT NOT NULL DEFAULT 'primary',
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "ultimaSync" TIMESTAMP(3),
    "ultimoErro" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IntegracaoGoogleCalendar_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConfiguracaoWhatsApp" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "phoneNumberId" TEXT,
    "businessAccountId" TEXT,
    "accessToken" TEXT,
    "verifyToken" TEXT,
    "graphApiVersion" TEXT NOT NULL DEFAULT 'v21.0',
    "numeroConectado" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT false,
    "ultimoErro" TEXT,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConfiguracaoWhatsApp_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationJob" (
    "id" TEXT NOT NULL,
    "agendamentoId" TEXT,
    "evento" "NotificationEvento" NOT NULL,
    "canal" "NotificationCanal" NOT NULL,
    "destinatario" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "tentativas" INTEGER NOT NULL DEFAULT 0,
    "proximaTentativa" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "erro" TEXT,
    "chaveUnica" TEXT NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processadoEm" TIMESTAMP(3),

    CONSTRAINT "NotificationJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NotificationLog" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "canal" "NotificationCanal" NOT NULL,
    "sucesso" BOOLEAN NOT NULL,
    "messageId" TEXT,
    "detalhe" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NotificationLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PasswordResetToken" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiraEm" TIMESTAMP(3) NOT NULL,
    "usadoEm" TIMESTAMP(3),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordResetToken_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "usuarioId" TEXT,
    "acao" TEXT NOT NULL,
    "entidade" TEXT NOT NULL,
    "entidadeId" TEXT,
    "detalhes" JSONB,
    "ip" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CategoriaServico_nome_key" ON "CategoriaServico"("nome");

-- CreateIndex
CREATE INDEX "HorarioFuncionamento_diaSemana_idx" ON "HorarioFuncionamento"("diaSemana");

-- CreateIndex
CREATE UNIQUE INDEX "HorarioFuncionamento_diaSemana_inicio_fim_key" ON "HorarioFuncionamento"("diaSemana", "inicio", "fim");

-- CreateIndex
CREATE UNIQUE INDEX "TokenAgendamento_tokenHash_key" ON "TokenAgendamento"("tokenHash");

-- CreateIndex
CREATE INDEX "TokenAgendamento_agendamentoId_idx" ON "TokenAgendamento"("agendamentoId");

-- CreateIndex
CREATE INDEX "TokenAgendamento_expiraEm_idx" ON "TokenAgendamento"("expiraEm");

-- CreateIndex
CREATE UNIQUE INDEX "ConfiguracaoNotificacao_evento_canal_key" ON "ConfiguracaoNotificacao"("evento", "canal");

-- CreateIndex
CREATE UNIQUE INDEX "IntegracaoGoogleCalendar_funcionarioId_key" ON "IntegracaoGoogleCalendar"("funcionarioId");

-- CreateIndex
CREATE UNIQUE INDEX "NotificationJob_chaveUnica_key" ON "NotificationJob"("chaveUnica");

-- CreateIndex
CREATE INDEX "NotificationJob_status_proximaTentativa_idx" ON "NotificationJob"("status", "proximaTentativa");

-- CreateIndex
CREATE INDEX "NotificationJob_agendamentoId_idx" ON "NotificationJob"("agendamentoId");

-- CreateIndex
CREATE INDEX "NotificationLog_jobId_idx" ON "NotificationLog"("jobId");

-- CreateIndex
CREATE INDEX "NotificationLog_messageId_idx" ON "NotificationLog"("messageId");

-- CreateIndex
CREATE UNIQUE INDEX "PasswordResetToken_tokenHash_key" ON "PasswordResetToken"("tokenHash");

-- CreateIndex
CREATE INDEX "PasswordResetToken_usuarioId_idx" ON "PasswordResetToken"("usuarioId");

-- CreateIndex
CREATE INDEX "PasswordResetToken_expiraEm_idx" ON "PasswordResetToken"("expiraEm");

-- CreateIndex
CREATE INDEX "AuditLog_entidade_entidadeId_idx" ON "AuditLog"("entidade", "entidadeId");

-- CreateIndex
CREATE INDEX "AuditLog_usuarioId_idx" ON "AuditLog"("usuarioId");

-- CreateIndex
CREATE INDEX "AuditLog_criadoEm_idx" ON "AuditLog"("criadoEm");

-- CreateIndex
CREATE INDEX "Agendamento_googleEventId_idx" ON "Agendamento"("googleEventId");

-- CreateIndex
CREATE INDEX "Agendamento_googleSyncStatus_idx" ON "Agendamento"("googleSyncStatus");

-- CreateIndex
CREATE INDEX "BloqueioAgenda_inicio_fim_idx" ON "BloqueioAgenda"("inicio", "fim");

-- CreateIndex
CREATE UNIQUE INDEX "Funcionario_usuarioId_key" ON "Funcionario"("usuarioId");

-- CreateIndex
CREATE INDEX "Funcionario_ativo_idx" ON "Funcionario"("ativo");

-- CreateIndex
CREATE INDEX "Pagamento_pagoEm_idx" ON "Pagamento"("pagoEm");

-- CreateIndex
CREATE INDEX "Servico_ativo_idx" ON "Servico"("ativo");

-- CreateIndex
CREATE INDEX "Servico_categoriaId_idx" ON "Servico"("categoriaId");

-- CreateIndex
CREATE INDEX "Usuario_telefone_idx" ON "Usuario"("telefone");

-- CreateIndex
CREATE INDEX "Usuario_role_ativo_idx" ON "Usuario"("role", "ativo");

-- AddForeignKey
ALTER TABLE "Funcionario" ADD CONSTRAINT "Funcionario_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Servico" ADD CONSTRAINT "Servico_categoriaId_fkey" FOREIGN KEY ("categoriaId") REFERENCES "CategoriaServico"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TokenAgendamento" ADD CONSTRAINT "TokenAgendamento_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "Agendamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IntegracaoGoogleCalendar" ADD CONSTRAINT "IntegracaoGoogleCalendar_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationJob" ADD CONSTRAINT "NotificationJob_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "Agendamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NotificationLog" ADD CONSTRAINT "NotificationLog_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "NotificationJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PasswordResetToken" ADD CONSTRAINT "PasswordResetToken_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_usuarioId_fkey" FOREIGN KEY ("usuarioId") REFERENCES "Usuario"("id") ON DELETE SET NULL ON UPDATE CASCADE;

