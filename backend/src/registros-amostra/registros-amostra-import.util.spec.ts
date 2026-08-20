import { normalizarEnum, parseCsvTexto, parseDataPlanilha } from './registros-amostra-import.util';

describe('normalizarEnum', () => {
  const valores = ['AMBIENTE', 'REFRIGERADA', 'CONGELADO', 'AMBIENTE_CONGELADO'] as const;

  it('aceita valor já no formato correto', () => {
    expect(normalizarEnum('AMBIENTE', valores)).toBe('AMBIENTE');
  });

  it('normaliza minúsculas e espaços', () => {
    expect(normalizarEnum('ambiente congelado', valores)).toBe('AMBIENTE_CONGELADO');
  });

  it('remove acentos', () => {
    expect(normalizarEnum('refrigerádà', ['REFRIGERADA'] as const)).toBe('REFRIGERADA');
  });

  it('retorna null para valor inválido', () => {
    expect(normalizarEnum('QUALQUER_COISA', valores)).toBeNull();
  });
});

describe('parseDataPlanilha', () => {
  it('retorna null para string vazia', () => {
    expect(parseDataPlanilha('')).toBeNull();
  });

  it('interpreta data ISO', () => {
    const d = parseDataPlanilha('2026-08-14');
    expect(d?.getUTCFullYear()).toBe(2026);
    expect(d?.getUTCMonth()).toBe(7);
    expect(d?.getUTCDate()).toBe(14);
  });

  it('retorna null para data inválida', () => {
    expect(parseDataPlanilha('não é uma data')).toBeNull();
  });
});

describe('parseCsvTexto', () => {
  it('preserva acentos e datas exatamente como no texto', () => {
    const csv = 'Data do mês,Observações\r\n2026-08-15,Linha de teste';
    expect(parseCsvTexto(csv)).toEqual([{ 'Data do mês': '2026-08-15', Observações: 'Linha de teste' }]);
  });

  it('remove o BOM UTF-8 do início do arquivo', () => {
    const csv = '﻿Coluna\r\nvalor';
    expect(parseCsvTexto(csv)).toEqual([{ Coluna: 'valor' }]);
  });

  it('trata campos entre aspas com vírgula interna', () => {
    const csv = 'A,B\r\n"1,2",3';
    expect(parseCsvTexto(csv)).toEqual([{ A: '1,2', B: '3' }]);
  });

  it('trata aspas duplicadas como escape de aspas literal', () => {
    const csv = 'A\r\n"ele disse ""oi"""';
    expect(parseCsvTexto(csv)).toEqual([{ A: 'ele disse "oi"' }]);
  });

  it('lida com múltiplas linhas', () => {
    const csv = 'A,B\r\n1,2\r\n3,4';
    expect(parseCsvTexto(csv)).toEqual([
      { A: '1', B: '2' },
      { A: '3', B: '4' },
    ]);
  });

  it('retorna lista vazia para texto vazio', () => {
    expect(parseCsvTexto('')).toEqual([]);
  });
});
