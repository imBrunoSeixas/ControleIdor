/*
  Warnings:

  - Made the column `awb` on table `registros_amostra` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "registros_amostra" ALTER COLUMN "accessionNumber" DROP NOT NULL,
ALTER COLUMN "awb" SET NOT NULL;
