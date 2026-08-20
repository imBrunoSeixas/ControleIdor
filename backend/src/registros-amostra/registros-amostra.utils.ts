const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Conta valores distintos separados por "/" ou ";" em accessionNumber/awb.
 * Usa o awb quando preenchido (pode ter anotações de transportadora), senão o accessionNumber.
 */
export function calcularQtdAwb(accessionNumber?: string | null, awb?: string | null): number {
  const source = awb?.trim() ? awb : accessionNumber;
  if (!source?.trim()) return 0;

  const valores = source
    .split(/[/;]/)
    .map((v) => v.trim())
    .filter((v) => v.length > 0);

  return new Set(valores).size;
}

/** Diferença em dias entre dataColeta e dataEmbarque; null se ainda não embarcou. */
export function calcularLeadTimeDias(dataColeta: Date, dataEmbarque?: Date | null): number | null {
  if (!dataEmbarque) return null;
  const diffMs = dataEmbarque.getTime() - dataColeta.getTime();
  return Math.round(diffMs / MS_PER_DAY);
}

/** Amostra considerada "atrasada" quando agendada há mais de DIAS_LIMITE_ATRASO dias e ainda não enviada. */
export const DIAS_LIMITE_ATRASO = 7;

export function dataLimiteAtraso(): Date {
  const limite = new Date();
  limite.setDate(limite.getDate() - DIAS_LIMITE_ATRASO);
  limite.setHours(0, 0, 0, 0);
  return limite;
}
