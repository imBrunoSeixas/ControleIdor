import { calcularLeadTimeDias, calcularQtdAwb } from './registros-amostra.utils';

describe('calcularQtdAwb', () => {
  it('conta valores distintos separados por /', () => {
    expect(calcularQtdAwb('AC123/AC456/AC789')).toBe(3);
  });

  it('conta valores distintos separados por ;', () => {
    expect(calcularQtdAwb('AC123;AC456')).toBe(2);
  });

  it('usa awb quando preenchido, ignorando accessionNumber', () => {
    expect(calcularQtdAwb('AC123', 'Predicine: 620X111/LC: 620X222')).toBe(2);
  });

  it('deduplica valores repetidos', () => {
    expect(calcularQtdAwb('AC123/AC123')).toBe(1);
  });

  it('retorna 0 para string vazia', () => {
    expect(calcularQtdAwb('')).toBe(0);
  });

  it('retorna 1 para um único valor sem separador', () => {
    expect(calcularQtdAwb('AC123')).toBe(1);
  });
});

describe('calcularLeadTimeDias', () => {
  it('retorna null quando não há dataEmbarque', () => {
    expect(calcularLeadTimeDias(new Date('2026-01-01'), null)).toBeNull();
  });

  it('calcula a diferença em dias', () => {
    expect(calcularLeadTimeDias(new Date('2026-01-01'), new Date('2026-01-05'))).toBe(4);
  });

  it('retorna 0 quando agendamento e embarque são o mesmo dia', () => {
    expect(calcularLeadTimeDias(new Date('2026-01-01'), new Date('2026-01-01'))).toBe(0);
  });
});
