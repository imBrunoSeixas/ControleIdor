-- CreateEnum
CREATE TYPE "Role" AS ENUM ('ADMIN', 'COORDENADOR', 'OPERADOR');

-- CreateEnum
CREATE TYPE "EstudoStatus" AS ENUM ('ATIVO', 'ENCERRADO', 'PAUSADO');

-- CreateEnum
CREATE TYPE "TipoTransporte" AS ENUM ('AMBIENTE', 'REFRIGERADA', 'CONGELADO', 'AMBIENTE_CONGELADO');

-- CreateEnum
CREATE TYPE "StatusEmbarque" AS ENUM ('ENVIADO', 'NAO_ENVIADO', 'PENDENTE');

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "estudos" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "protocolo" TEXT NOT NULL,
    "status" "EstudoStatus" NOT NULL DEFAULT 'ATIVO',
    "observacoes" TEXT,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "estudos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couriers" (
    "id" UUID NOT NULL,
    "nome" TEXT NOT NULL,
    "contato" TEXT,
    "ativo" BOOLEAN NOT NULL DEFAULT true,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "couriers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participantes" (
    "id" UUID NOT NULL,
    "codigoParticipante" TEXT NOT NULL,
    "estudoId" UUID NOT NULL,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "participantes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "registros_amostra" (
    "id" UUID NOT NULL,
    "dataRegistro" DATE NOT NULL,
    "participanteId" UUID NOT NULL,
    "estudoId" UUID NOT NULL,
    "visita" TEXT NOT NULL,
    "accessionNumber" TEXT NOT NULL,
    "awb" TEXT,
    "qtdAwb" INTEGER NOT NULL DEFAULT 0,
    "dataAgendamento" DATE NOT NULL,
    "tipoTransporte" "TipoTransporte" NOT NULL,
    "dataEmbarque" DATE,
    "courierId" UUID,
    "statusEmbarque" "StatusEmbarque" NOT NULL,
    "leadTimeDias" INTEGER,
    "observacoes" TEXT,
    "criadoPorId" UUID,
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "registros_amostra_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE UNIQUE INDEX "couriers_nome_key" ON "couriers"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "participantes_estudoId_codigoParticipante_key" ON "participantes"("estudoId", "codigoParticipante");

-- CreateIndex
CREATE INDEX "registros_amostra_estudoId_idx" ON "registros_amostra"("estudoId");

-- CreateIndex
CREATE INDEX "registros_amostra_courierId_idx" ON "registros_amostra"("courierId");

-- CreateIndex
CREATE INDEX "registros_amostra_participanteId_idx" ON "registros_amostra"("participanteId");

-- CreateIndex
CREATE INDEX "registros_amostra_statusEmbarque_idx" ON "registros_amostra"("statusEmbarque");

-- CreateIndex
CREATE INDEX "registros_amostra_dataAgendamento_idx" ON "registros_amostra"("dataAgendamento");

-- AddForeignKey
ALTER TABLE "participantes" ADD CONSTRAINT "participantes_estudoId_fkey" FOREIGN KEY ("estudoId") REFERENCES "estudos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_amostra" ADD CONSTRAINT "registros_amostra_participanteId_fkey" FOREIGN KEY ("participanteId") REFERENCES "participantes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_amostra" ADD CONSTRAINT "registros_amostra_estudoId_fkey" FOREIGN KEY ("estudoId") REFERENCES "estudos"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_amostra" ADD CONSTRAINT "registros_amostra_courierId_fkey" FOREIGN KEY ("courierId") REFERENCES "couriers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "registros_amostra" ADD CONSTRAINT "registros_amostra_criadoPorId_fkey" FOREIGN KEY ("criadoPorId") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
