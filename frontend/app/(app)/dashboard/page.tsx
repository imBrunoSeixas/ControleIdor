'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FiDownload, FiFileText } from 'react-icons/fi';
import { api, ApiError } from '@/lib/api';
import { useTheme } from '@/lib/theme-context';
import { exportElementAsImage } from '@/lib/export-image';
import { gerarRelatorioPdf } from '@/lib/pdf-report';
import {
  DashboardResumo,
  IndicadorDiario,
  IndicadorMensal,
  IndicadorPorCourier,
  IndicadorPorEstudo,
} from '@/lib/types';

function slugify(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

function Card({ label, value, href, warn }: { label: string; value: string | number; href?: string; warn?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);

  const exportar = (e: React.MouseEvent, format: 'png' | 'jpeg') => {
    e.preventDefault();
    e.stopPropagation();
    if (ref.current) exportElementAsImage(ref.current, `kpi-${slugify(label)}`, format);
  };

  const content = (
    <div
      ref={ref}
      className={`panel relative p-4 ${warn ? 'outline-amber-400 dark:outline-amber-500/50' : ''} ${href ? 'transition-colors hover:outline-indigo-400' : ''}`}
    >
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${warn ? 'text-amber-600 dark:text-amber-400' : 'text-gray-900 dark:text-white'}`}>
        {value}
      </p>
      <div className="no-export absolute right-2 top-2 flex gap-1">
        <button
          type="button"
          onClick={(e) => exportar(e, 'png')}
          title="Exportar PNG"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <FiDownload size={12} />
          <span className="sr-only">PNG</span>
        </button>
        <button
          type="button"
          onClick={(e) => exportar(e, 'jpeg')}
          title="Exportar JPEG"
          className="rounded px-1 py-1 text-[10px] font-semibold text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-500 dark:hover:bg-white/10 dark:hover:text-white"
        >
          JPG
        </button>
      </div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

export default function DashboardPage() {
  const { theme } = useTheme();
  const gridColor = theme === 'dark' ? '#ffffff1a' : '#0000001a';
  const axisColor = theme === 'dark' ? '#9ca3af' : '#6b7280';
  const tooltipStyle = { background: theme === 'dark' ? '#1f2937' : '#ffffff', border: 'none', color: theme === 'dark' ? '#fff' : '#111827' };

  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [resumo, setResumo] = useState<DashboardResumo | null>(null);
  const [diario, setDiario] = useState<IndicadorDiario[]>([]);
  const [mensal, setMensal] = useState<IndicadorMensal[]>([]);
  const [porEstudo, setPorEstudo] = useState<IndicadorPorEstudo[]>([]);
  const [porCourier, setPorCourier] = useState<IndicadorPorCourier[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = { dataInicio: dataInicio || undefined, dataFim: dataFim || undefined };
    setLoading(true);
    setErro(null);
    Promise.all([
      api.get<DashboardResumo>('/dashboard/resumo', params),
      api.get<IndicadorDiario[]>('/indicadores/diario', params),
      api.get<IndicadorMensal[]>('/indicadores/mensal', params),
      api.get<IndicadorPorEstudo[]>('/indicadores/por-estudo', params),
      api.get<IndicadorPorCourier[]>('/indicadores/por-courier', params),
    ])
      .then(([r, d, m, pe, pc]) => {
        setResumo(r);
        setDiario(d);
        setMensal(m);
        setPorEstudo(pe);
        setPorCourier(pc);
      })
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar indicadores'))
      .finally(() => setLoading(false));
  }, [dataInicio, dataFim]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h1>
        <div className="flex items-end gap-3">
          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">De</label>
            <input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} className="field-input py-1.5 text-sm" />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500 dark:text-gray-400">Até</label>
            <input type="date" value={dataFim} onChange={(e) => setDataFim(e.target.value)} className="field-input py-1.5 text-sm" />
          </div>
          <button
            type="button"
            disabled={!resumo}
            onClick={() => gerarRelatorioPdf({ resumo, porEstudo, porCourier, mensal, dataInicio, dataFim })}
            className="btn-primary flex items-center gap-2 disabled:opacity-50"
          >
            <FiFileText size={16} />
            Exportar PDF
          </button>
        </div>
      </div>

      {erro && <p className="error-banner">{erro}</p>}
      {loading && <p className="text-sm text-gray-500 dark:text-gray-400">Carregando...</p>}

      {resumo && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-7">
          <Card label="Registros" value={resumo.totalRegistros} />
          <Card label="AWBs" value={resumo.totalAwbs} />
          <Card label="Participantes" value={resumo.participantesDistintos} />
          <Card label="Estudos ativos" value={resumo.estudosAtivos} />
          <Card label="Couriers ativos" value={resumo.couriersAtivos} />
          <Card label="Lead time médio (dias)" value={resumo.leadTimeMedioDias ?? '—'} />
          <Card
            label="Amostras atrasadas"
            value={resumo.amostrasAtrasadas}
            warn={resumo.amostrasAtrasadas > 0}
            href="/registros-amostra?atrasado=true"
          />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="panel p-4">
          <h2 className="mb-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Registros por dia</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={diario}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="data" stroke={axisColor} fontSize={12} tickFormatter={(v) => v?.slice(5)} />
              <YAxis stroke={axisColor} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Line type="monotone" dataKey="registros" name="Registros" stroke="#6366f1" strokeWidth={2} />
              <Line type="monotone" dataKey="awbs" name="AWBs" stroke="#22d3ee" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="panel p-4">
          <h2 className="mb-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Volume mensal</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={mensal}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
              <XAxis dataKey="mes" stroke={axisColor} fontSize={12} tickFormatter={(v) => v?.slice(0, 7)} />
              <YAxis stroke={axisColor} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="registros" name="Registros" fill="#6366f1" />
              <Bar dataKey="awbs" name="AWBs" fill="#22d3ee" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="panel p-4 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Por estudo</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="py-2 pr-4">Estudo</th>
                  <th className="py-2 pr-4">Registros</th>
                  <th className="py-2 pr-4">AWBs</th>
                  <th className="py-2 pr-4">Participantes</th>
                  <th className="py-2 pr-4">% Volume</th>
                  <th className="py-2 pr-4">Lead time médio</th>
                </tr>
              </thead>
              <tbody className="text-gray-800 dark:text-gray-200">
                {porEstudo.map((e) => (
                  <tr key={e.estudoId} className="border-t border-gray-200 dark:border-white/5">
                    <td className="py-2 pr-4">
                      {e.nome} <span className="text-gray-400 dark:text-gray-500">({e.protocolo})</span>
                    </td>
                    <td className="py-2 pr-4">{e.registros}</td>
                    <td className="py-2 pr-4">{e.awbs}</td>
                    <td className="py-2 pr-4">{e.participantes}</td>
                    <td className="py-2 pr-4">{e.percentualVolume}%</td>
                    <td className="py-2 pr-4">{e.leadTimeMedioDias ?? '—'}</td>
                  </tr>
                ))}
                {porEstudo.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-gray-400 dark:text-gray-500">
                      Sem dados no período
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel p-4 lg:col-span-2">
          <h2 className="mb-4 text-sm font-semibold text-gray-600 dark:text-gray-300">Por courier</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 dark:text-gray-400">
                <tr>
                  <th className="py-2 pr-4">Courier</th>
                  <th className="py-2 pr-4">Registros</th>
                  <th className="py-2 pr-4">AWBs</th>
                  <th className="py-2 pr-4">Participantes</th>
                  <th className="py-2 pr-4">% Volume</th>
                  <th className="py-2 pr-4">Lead time médio</th>
                </tr>
              </thead>
              <tbody className="text-gray-800 dark:text-gray-200">
                {porCourier.map((c) => (
                  <tr key={c.courierId} className="border-t border-gray-200 dark:border-white/5">
                    <td className="py-2 pr-4">{c.nome}</td>
                    <td className="py-2 pr-4">{c.registros}</td>
                    <td className="py-2 pr-4">{c.awbs}</td>
                    <td className="py-2 pr-4">{c.participantes}</td>
                    <td className="py-2 pr-4">{c.percentualVolume}%</td>
                    <td className="py-2 pr-4">{c.leadTimeMedioDias ?? '—'}</td>
                  </tr>
                ))}
                {porCourier.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-4 text-center text-gray-400 dark:text-gray-500">
                      Sem dados no período
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
