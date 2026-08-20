/*
  Warnings:

  - Made the column `dataColeta` on table `registros_amostra` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "registros_amostra" ALTER COLUMN "dataColeta" SET NOT NULL;
