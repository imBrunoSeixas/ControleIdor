import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { DashboardResumo, IndicadorMensal, IndicadorPorCourier, IndicadorPorEstudo } from './types';

function ensureSpace(doc: jsPDF, y: number, needed = 24): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 15) {
    doc.addPage();
    return 20;
  }
  return y;
}

export function gerarRelatorioPdf(params: {
  resumo: DashboardResumo | null;
  porEstudo: IndicadorPorEstudo[];
  porCourier: IndicadorPorCourier[];
  mensal: IndicadorMensal[];
  dataInicio?: string;
  dataFim?: string;
}) {
  const { resumo, porEstudo, porCourier, mensal, dataInicio, dataFim } = params;
  const doc = new jsPDF();
  const periodo = dataInicio || dataFim ? `${dataInicio || '...'} a ${dataFim || '...'}` : 'Todo o período';

  doc.setFontSize(16);
  doc.setTextColor(0);
  doc.text('Relatório de Rastreamento de Amostras', 14, 18);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Período: ${periodo}`, 14, 25);
  doc.text(`Gerado em: ${new Date().toLocaleString('pt-BR')}`, 14, 30);

  let y = 40;

  if (resumo) {
    y = ensureSpace(doc, y);
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text('Resumo geral', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [['Registros', 'AWBs', 'Participantes', 'Estudos ativos', 'Couriers ativos', 'Lead time médio (dias)', 'Amostras atrasadas']],
      body: [
        [
          resumo.totalRegistros,
          resumo.totalAwbs,
          resumo.participantesDistintos,
          resumo.estudosAtivos,
          resumo.couriersAtivos,
          resumo.leadTimeMedioDias ?? '—',
          resumo.amostrasAtrasadas,
        ],
      ],
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  }

  if (porEstudo.length > 0) {
    y = ensureSpace(doc, y);
    doc.setFontSize(12);
    doc.text('Por estudo', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [['Estudo', 'Protocolo', 'Registros', 'AWBs', 'Participantes', '% Volume', 'Lead time médio']],
      body: porEstudo.map((e) => [
        e.nome,
        e.protocolo,
        e.registros,
        e.awbs,
        e.participantes,
        `${e.percentualVolume}%`,
        e.leadTimeMedioDias ?? '—',
      ]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  }

  if (porCourier.length > 0) {
    y = ensureSpace(doc, y);
    doc.setFontSize(12);
    doc.text('Por courier', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [['Courier', 'Registros', 'AWBs', 'Participantes', '% Volume', 'Lead time médio']],
      body: porCourier.map((c) => [
        c.nome,
        c.registros,
        c.awbs,
        c.participantes,
        `${c.percentualVolume}%`,
        c.leadTimeMedioDias ?? '—',
      ]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });
    y = (doc as any).lastAutoTable.finalY + 12;
  }

  if (mensal.length > 0) {
    y = ensureSpace(doc, y);
    doc.setFontSize(12);
    doc.text('Evolução mensal', 14, y);
    autoTable(doc, {
      startY: y + 4,
      head: [['Mês', 'Registros', 'AWBs', 'Média AWB/registro', 'Participantes', 'Estudos', 'Lead time médio']],
      body: mensal.map((m) => [
        m.mes?.slice(0, 7),
        m.registros,
        m.awbs,
        m.mediaAwbPorRegistro,
        m.participantesDistintos,
        m.estudosDistintos,
        m.leadTimeMedioDias ?? '—',
      ]),
      theme: 'grid',
      styles: { fontSize: 9 },
      headStyles: { fillColor: [79, 70, 229] },
    });
  }

  const sufixo = dataInicio || dataFim ? `-${dataInicio || 'inicio'}-a-${dataFim || 'fim'}` : '';
  doc.save(`relatorio-amostras${sufixo}.pdf`);
}
