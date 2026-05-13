-- CreateEnum
CREATE TYPE "UsuarioRole" AS ENUM ('admin', 'cliente');

-- CreateEnum
CREATE TYPE "AgendamentoStatus" AS ENUM ('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU');

-- CreateEnum
CREATE TYPE "AgendamentoOrigem" AS ENUM ('CLIENTE', 'ADMIN');

-- CreateEnum
CREATE TYPE "PagamentoStatus" AS ENUM ('PENDENTE', 'PAGO', 'CANCELADO', 'ESTORNADO', 'FALHOU');

-- CreateEnum
CREATE TYPE "PagamentoMetodo" AS ENUM ('DINHEIRO', 'PIX', 'CARTAO_CREDITO', 'CARTAO_DEBITO', 'ONLINE', 'OUTRO');

-- Normalize role values before converting to enum.
UPDATE "Usuario"
SET "role" = 'cliente'
WHERE "role" NOT IN ('admin', 'cliente');

-- AlterTable
ALTER TABLE "Usuario" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Usuario" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "Usuario" ALTER COLUMN "role" TYPE "UsuarioRole" USING ("role"::"UsuarioRole");
ALTER TABLE "Usuario" ALTER COLUMN "role" SET DEFAULT 'cliente';

-- AlterTable
ALTER TABLE "Funcionario" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "Servico" ADD COLUMN "ativo" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "BloqueioAgenda" (
    "id" TEXT NOT NULL,
    "funcionarioId" TEXT NOT NULL,
    "inicio" TIMESTAMP(3) NOT NULL,
    "fim" TIMESTAMP(3) NOT NULL,
    "motivo" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BloqueioAgenda_pkey" PRIMARY KEY ("id")
);

-- Normalize appointment status values before converting to enum.
UPDATE "Agendamento"
SET "status" = 'PENDENTE'
WHERE "status" NOT IN ('PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'NAO_COMPARECEU');

-- AlterTable
ALTER TABLE "Agendamento"
ADD COLUMN "fim" TIMESTAMP(3),
ADD COLUMN "duracaoMinutos" INTEGER,
ADD COLUMN "valor" DECIMAL(10,2),
ADD COLUMN "origem" "AgendamentoOrigem" NOT NULL DEFAULT 'CLIENTE',
ADD COLUMN "observacao" TEXT,
ADD COLUMN "canceladoPorId" TEXT,
ADD COLUMN "motivoCancelamento" TEXT,
ADD COLUMN "confirmadoEm" TIMESTAMP(3),
ADD COLUMN "concluidoEm" TIMESTAMP(3);

UPDATE "Agendamento" AS a
SET
  "duracaoMinutos" = s."duracao",
  "valor" = s."preco",
  "fim" = a."data" + (s."duracao" * INTERVAL '1 minute')
FROM "Servico" AS s
WHERE s."id" = a."servicoId";

ALTER TABLE "Agendamento" ALTER COLUMN "fim" SET NOT NULL;
ALTER TABLE "Agendamento" ALTER COLUMN "duracaoMinutos" SET NOT NULL;
ALTER TABLE "Agendamento" ALTER COLUMN "valor" SET NOT NULL;
ALTER TABLE "Agendamento" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Agendamento" ALTER COLUMN "status" TYPE "AgendamentoStatus" USING ("status"::"AgendamentoStatus");
ALTER TABLE "Agendamento" ALTER COLUMN "status" SET DEFAULT 'PENDENTE';

-- Normalize payment status values before converting to enum.
UPDATE "Pagamento"
SET "status" = 'PENDENTE'
WHERE "status" NOT IN ('PENDENTE', 'PAGO', 'CANCELADO', 'ESTORNADO', 'FALHOU');

-- AlterTable
ALTER TABLE "Pagamento"
ADD COLUMN "metodo" "PagamentoMetodo",
ADD COLUMN "pagoEm" TIMESTAMP(3),
ADD COLUMN "externalId" TEXT;

ALTER TABLE "Pagamento" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Pagamento" ALTER COLUMN "status" TYPE "PagamentoStatus" USING ("status"::"PagamentoStatus");
ALTER TABLE "Pagamento" ALTER COLUMN "status" SET DEFAULT 'PENDENTE';

-- AlterTable
ALTER TABLE "Avaliacao" ADD COLUMN "agendamentoId" TEXT;

-- DropForeignKey
ALTER TABLE "Pagamento" DROP CONSTRAINT "Pagamento_agendamentoId_fkey";

-- CreateIndex
CREATE UNIQUE INDEX "Disponibilidade_funcionarioId_diaSemana_inicio_fim_key" ON "Disponibilidade"("funcionarioId", "diaSemana", "inicio", "fim");

-- CreateIndex
CREATE INDEX "Disponibilidade_funcionarioId_diaSemana_idx" ON "Disponibilidade"("funcionarioId", "diaSemana");

-- CreateIndex
CREATE INDEX "BloqueioAgenda_funcionarioId_inicio_fim_idx" ON "BloqueioAgenda"("funcionarioId", "inicio", "fim");

-- CreateIndex
CREATE INDEX "Agendamento_funcionarioId_data_fim_idx" ON "Agendamento"("funcionarioId", "data", "fim");

-- CreateIndex
CREATE INDEX "Agendamento_usuarioId_data_fim_idx" ON "Agendamento"("usuarioId", "data", "fim");

-- CreateIndex
CREATE INDEX "Agendamento_status_data_idx" ON "Agendamento"("status", "data");

-- CreateIndex
CREATE INDEX "Pagamento_status_idx" ON "Pagamento"("status");

-- CreateIndex
CREATE INDEX "Pagamento_externalId_idx" ON "Pagamento"("externalId");

-- CreateIndex
CREATE UNIQUE INDEX "Avaliacao_agendamentoId_key" ON "Avaliacao"("agendamentoId");

-- CreateIndex
CREATE INDEX "Avaliacao_usuarioId_idx" ON "Avaliacao"("usuarioId");

-- CreateIndex
CREATE INDEX "Avaliacao_funcionarioId_idx" ON "Avaliacao"("funcionarioId");

-- AddForeignKey
ALTER TABLE "BloqueioAgenda" ADD CONSTRAINT "BloqueioAgenda_funcionarioId_fkey" FOREIGN KEY ("funcionarioId") REFERENCES "Funcionario"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pagamento" ADD CONSTRAINT "Pagamento_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "Agendamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_agendamentoId_fkey" FOREIGN KEY ("agendamentoId") REFERENCES "Agendamento"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Domain checks
ALTER TABLE "Disponibilidade" ADD CONSTRAINT "Disponibilidade_diaSemana_check" CHECK ("diaSemana" BETWEEN 0 AND 6);
ALTER TABLE "Disponibilidade" ADD CONSTRAINT "Disponibilidade_horario_check" CHECK (
  "inicio" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  AND "fim" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'
  AND "inicio" < "fim"
);
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_intervalo_check" CHECK ("fim" > "data");
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_duracao_check" CHECK ("duracaoMinutos" > 0);
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_valor_check" CHECK ("valor" >= 0);
ALTER TABLE "BloqueioAgenda" ADD CONSTRAINT "BloqueioAgenda_intervalo_check" CHECK ("fim" > "inicio");
ALTER TABLE "Avaliacao" ADD CONSTRAINT "Avaliacao_nota_check" CHECK ("nota" BETWEEN 1 AND 5);

-- Active appointments must not overlap for the same professional or customer.
CREATE EXTENSION IF NOT EXISTS btree_gist;
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_funcionario_sem_sobreposicao" EXCLUDE USING gist (
  "funcionarioId" WITH =,
  tsrange("data", "fim", '[)') WITH &&
) WHERE ("status" IN ('PENDENTE', 'CONFIRMADO'));
ALTER TABLE "Agendamento" ADD CONSTRAINT "Agendamento_usuario_sem_sobreposicao" EXCLUDE USING gist (
  "usuarioId" WITH =,
  tsrange("data", "fim", '[)') WITH &&
) WHERE ("status" IN ('PENDENTE', 'CONFIRMADO'));
