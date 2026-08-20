import { Courier, Estudo, Participante, RegistroAmostra } from '@prisma/client';

const MESES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
/** BOM UTF-8, para o Excel reconhecer acentos corretamente ao abrir o CSV. */
const BOM = String.fromCharCode(0xfeff);

export const COLUNAS_EXPORTACAO = [
  'Data do mês',
  'Participante ID',
  'Protocolo',
  'Estudo',
  'Visita',
  'Accession Number',
  'AWB',
  'Data Agendamento',
  'Data da Coleta',
  'Tipo de Transporte',
  'Data Embarque',
  'Courier',
  'Mês',
  'Ano',
  'Mês-Ano',
  'Qtd. AWB',
  'Lead Time (dias)',
  'Status Embarque',
  'Observações',
] as const;

/** Colunas aceitas na importação (subconjunto das de exportação; Mês/Ano/Mês-Ano/Qtd. AWB/Lead Time são calculados). */
export const COLUNAS_IMPORTACAO = [
  'Data do mês',
  'Participante ID',
  'Protocolo',
  'Estudo',
  'Visita',
  'Accession Number',
  'AWB',
  'Data Agendamento',
  'Data da Coleta',
  'Tipo de Transporte',
  'Data Embarque',
  'Courier',
  'Status Embarque',
  'Observações',
] as const;

function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
  return str;
}

function formatDate(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : '';
}

type RegistroComRelacoes = RegistroAmostra & {
  estudo: Estudo;
  participante: Participante;
  courier: Courier | null;
};

export function gerarCsvRegistrosAmostra(registros: RegistroComRelacoes[]): string {
  const linhas = [COLUNAS_EXPORTACAO.map(csvEscape).join(',')];

  for (const r of registros) {
    const mes = MESES_PT[r.dataRegistro.getUTCMonth()];
    const ano = r.dataRegistro.getUTCFullYear();
    linhas.push(
      [
        formatDate(r.dataRegistro),
        r.participante.codigoParticipante,
        r.estudo.protocolo,
        r.estudo.nome,
        r.visita,
        r.accessionNumber,
        r.awb ?? '',
        formatDate(r.dataAgendamento),
        formatDate(r.dataColeta),
        r.tipoTransporte,
        formatDate(r.dataEmbarque),
        r.courier?.nome ?? '',
        mes,
        ano,
        `${mes}/${ano}`,
        r.qtdAwb,
        r.leadTimeDias ?? '',
        r.statusEmbarque,
        r.observacoes ?? '',
      ]
        .map(csvEscape)
        .join(','),
    );
  }

  return BOM + linhas.join('\r\n');
}

export function gerarCsvModeloImportacao(): string {
  const exemplo = [
    '2026-08-01',
    'E0704004',
    'D7404C00001',
    'SoundTrack B',
    'C1D1',
    'AC1000/AC1001',
    'LC: 620X100000',
    '2026-08-01',
    '2026-08-01',
    'AMBIENTE',
    '2026-08-03',
    'Marken',
    'ENVIADO',
    'Exemplo de observação',
  ];
  return BOM + [COLUNAS_IMPORTACAO.join(','), exemplo.map(csvEscape).join(',')].join('\r\n');
}
