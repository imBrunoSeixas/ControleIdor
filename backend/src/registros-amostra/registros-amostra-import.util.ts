export interface LinhaImportada {
  dataRegistro: string;
  participanteId: string;
  protocolo: string;
  estudoNome: string;
  visita: string;
  accessionNumber: string;
  awb: string;
  dataAgendamento: string;
  dataColeta: string;
  tipoTransporte: string;
  dataEmbarque: string;
  courier: string;
  statusEmbarque: string;
  observacoes: string;
}

export function normalizarLinha(raw: Record<string, unknown>): LinhaImportada {
  const get = (chave: string) => String(raw[chave] ?? '').trim();
  return {
    dataRegistro: get('Data do mês'),
    participanteId: get('Participante ID'),
    protocolo: get('Protocolo'),
    estudoNome: get('Estudo'),
    visita: get('Visita'),
    accessionNumber: get('Accession Number'),
    awb: get('AWB'),
    dataAgendamento: get('Data Agendamento'),
    dataColeta: get('Data da Coleta'),
    tipoTransporte: get('Tipo de Transporte'),
    dataEmbarque: get('Data Embarque'),
    courier: get('Courier'),
    statusEmbarque: get('Status Embarque'),
    observacoes: get('Observações'),
  };
}

/** Normaliza texto livre (ex.: "ambiente refrigerada", "Nao Enviado") para o formato de enum (AMBIENTE_REFRIGERADA). */
export function normalizarEnum<T extends string>(valor: string, valoresValidos: readonly T[]): T | null {
  const alvo = valor
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '_');
  return (valoresValidos as readonly string[]).includes(alvo) ? (alvo as T) : null;
}

/** Aceita "YYYY-MM-DD" ou qualquer string que Date consiga interpretar; retorna null se inválida. */
export function parseDataPlanilha(valor: string): Date | null {
  if (!valor) return null;
  const iso = /^\d{4}-\d{2}-\d{2}/.test(valor) ? valor.slice(0, 10) : valor;
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

/**
 * Parser CSV próprio (RFC4180: campos entre aspas, aspas duplicadas como escape, "," e quebras de linha dentro de aspas).
 * Usado para .csv em vez do parser CSV da lib xlsx, que adivinha encoding/tipos de data e corrompe acentos e datas.
 */
export function parseCsvTexto(texto: string): Record<string, string>[] {
  const semBom = texto.charCodeAt(0) === 0xfeff ? texto.slice(1) : texto;
  const linhas = dividirLinhasCsv(semBom);
  if (linhas.length === 0) return [];

  const cabecalho = linhas[0];
  return linhas.slice(1).map((valores) => {
    const linha: Record<string, string> = {};
    cabecalho.forEach((coluna, i) => {
      linha[coluna.trim()] = (valores[i] ?? '').trim();
    });
    return linha;
  });
}

function dividirLinhasCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let campo = '';
  let linhaAtual: string[] = [];
  let dentroDeAspas = false;

  for (let i = 0; i < texto.length; i++) {
    const char = texto[i];

    if (dentroDeAspas) {
      if (char === '"' && texto[i + 1] === '"') {
        campo += '"';
        i++;
      } else if (char === '"') {
        dentroDeAspas = false;
      } else {
        campo += char;
      }
      continue;
    }

    if (char === '"') {
      dentroDeAspas = true;
    } else if (char === ',') {
      linhaAtual.push(campo);
      campo = '';
    } else if (char === '\r') {
      // ignorado; a quebra de linha é tratada no \n
    } else if (char === '\n') {
      linhaAtual.push(campo);
      linhas.push(linhaAtual);
      campo = '';
      linhaAtual = [];
    } else {
      campo += char;
    }
  }

  if (campo.length > 0 || linhaAtual.length > 0) {
    linhaAtual.push(campo);
    linhas.push(linhaAtual);
  }

  return linhas.filter((l) => !(l.length === 1 && l[0] === ''));
}
