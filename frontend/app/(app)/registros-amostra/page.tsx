'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState } from 'react';
import { FiDownload, FiFileText, FiUpload, FiX } from 'react-icons/fi';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { useConfirm } from '@/lib/confirm-context';
import { Estudo, PaginatedResult, RegistroAmostra, ResultadoImportacao } from '@/lib/types';

const MESES_PT = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

function mesDe(dataISO: string) {
  return MESES_PT[new Date(dataISO).getUTCMonth()];
}
function anoDe(dataISO: string) {
  return new Date(dataISO).getUTCFullYear();
}
function mesAnoDe(dataISO: string) {
  return `${mesDe(dataISO)}/${anoDe(dataISO)}`;
}

export default function RegistrosAmostraPage() {
  return (
    <Suspense fallback={null}>
      <RegistrosAmostraContent />
    </Suspense>
  );
}

function RegistrosAmostraContent() {
  const { usuario } = useAuth();
  const { showToast } = useToast();
  const confirmar = useConfirm();
  const router = useRouter();
  const searchParams = useSearchParams();
  const podeExcluir = usuario?.role === 'ADMIN' || usuario?.role === 'COORDENADOR';
  const podeImportar = usuario?.role === 'ADMIN' || usuario?.role === 'COORDENADOR';

  const [search, setSearch] = useState('');
  const [estudoId, setEstudoId] = useState('');
  const [statusEmbarque, setStatusEmbarque] = useState('');
  const [atrasado, setAtrasado] = useState(searchParams?.get('atrasado') === 'true');
  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedResult<RegistroAmostra> | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [resultadoImportacao, setResultadoImportacao] = useState<ResultadoImportacao | null>(null);
  const arquivoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    api.get<PaginatedResult<Estudo>>('/estudos', { limit: 100 }).then((r) => setEstudos(r.data));
  }, []);

  const carregar = () => {
    api
      .get<PaginatedResult<RegistroAmostra>>('/registros-amostra', {
        search: search || undefined,
        estudoId: estudoId || undefined,
        statusEmbarque: statusEmbarque || undefined,
        atrasado: atrasado || undefined,
        page,
        limit: 10,
      })
      .then(setResult)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar registros'));
  };

  useEffect(carregar, [search, estudoId, statusEmbarque, atrasado, page]);

  const limparFiltroAtrasado = () => {
    setAtrasado(false);
    setPage(1);
    router.replace('/registros-amostra');
  };

  const exportarCsv = async () => {
    setExportando(true);
    try {
      await api.download(
        '/registros-amostra/export',
        { search: search || undefined, estudoId: estudoId || undefined, statusEmbarque: statusEmbarque || undefined, atrasado: atrasado || undefined },
        'registros-amostra.csv',
      );
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : 'Erro ao exportar CSV', 'error');
    } finally {
      setExportando(false);
    }
  };

  const baixarModelo = async () => {
    try {
      await api.download('/registros-amostra/modelo-importacao', undefined, 'modelo-importacao-amostras.csv');
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : 'Erro ao baixar modelo', 'error');
    }
  };

  const importarPlanilha = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setImportando(true);
    setResultadoImportacao(null);
    try {
      const resultado = await api.upload<ResultadoImportacao>('/registros-amostra/importar', file);
      setResultadoImportacao(resultado);
      if (resultado.falhas === 0) {
        showToast(`${resultado.sucesso} registro(s) importado(s) com sucesso`, 'success');
      } else {
        showToast(`${resultado.sucesso} importado(s), ${resultado.falhas} com erro — veja o detalhe abaixo`, 'error');
      }
      carregar();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Erro ao importar planilha', 'error');
    } finally {
      setImportando(false);
    }
  };

  const remover = async (id: string) => {
    const ok = await confirmar('Excluir este registro de amostra?', { danger: true, confirmLabel: 'Excluir' });
    if (!ok) return;
    try {
      await api.delete(`/registros-amostra/${id}`);
      showToast('Registro excluído com sucesso', 'success');
      carregar();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : 'Erro ao excluir', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Registros de amostra</h1>
        <div className="flex flex-wrap items-center gap-2">
          {podeImportar && (
            <>
              <button type="button" onClick={baixarModelo} className="btn-secondary flex items-center gap-2">
                <FiFileText size={14} />
                Baixar modelo
              </button>
              <button
                type="button"
                disabled={importando}
                onClick={() => arquivoInputRef.current?.click()}
                className="btn-secondary flex items-center gap-2 disabled:opacity-50"
              >
                <FiUpload size={14} />
                {importando ? 'Importando...' : 'Importar planilha'}
              </button>
              <input
                ref={arquivoInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={importarPlanilha}
              />
            </>
          )}
          <button type="button" disabled={exportando} onClick={exportarCsv} className="btn-secondary flex items-center gap-2 disabled:opacity-50">
            <FiDownload size={14} />
            {exportando ? 'Exportando...' : 'Exportar CSV'}
          </button>
          <Link href="/registros-amostra/novo" className="btn-primary">
            Novo registro
          </Link>
        </div>
      </div>

      {resultadoImportacao && (
        <div className="panel space-y-2 p-4 text-sm">
          <div className="flex items-center justify-between">
            <p className="text-gray-700 dark:text-gray-200">
              Importação: <strong>{resultadoImportacao.sucesso}</strong> de {resultadoImportacao.totalLinhas} linha(s) importadas
              {resultadoImportacao.falhas > 0 && (
                <span className="text-red-600 dark:text-red-400"> · {resultadoImportacao.falhas} com erro</span>
              )}
            </p>
            <button onClick={() => setResultadoImportacao(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
              <FiX size={16} />
            </button>
          </div>
          {resultadoImportacao.erros.length > 0 && (
            <ul className="max-h-40 space-y-1 overflow-y-auto text-red-600 dark:text-red-400">
              {resultadoImportacao.erros.map((e, i) => (
                <li key={i}>
                  Linha {e.linha}: {e.erro}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Buscar por accession, AWB ou participante"
          value={search}
          onChange={(e) => {
            setPage(1);
            setSearch(e.target.value);
          }}
          className="field-input w-auto py-1.5 text-sm"
        />
        <select
          value={estudoId}
          onChange={(e) => {
            setPage(1);
            setEstudoId(e.target.value);
          }}
          className="field-input w-auto py-1.5 text-sm"
        >
          <option value="">Todos os estudos</option>
          {estudos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome}
            </option>
          ))}
        </select>
        <select
          value={statusEmbarque}
          onChange={(e) => {
            setPage(1);
            setStatusEmbarque(e.target.value);
          }}
          className="field-input w-auto py-1.5 text-sm"
        >
          <option value="">Todos os status</option>
          <option value="NAO_ENVIADO">NAO_ENVIADO</option>
          <option value="PENDENTE">PENDENTE</option>
          <option value="ENVIADO">ENVIADO</option>
        </select>
      </div>

      {atrasado && (
        <div className="flex items-center gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
          <span>Mostrando apenas amostras atrasadas (não enviadas, agendadas há mais de 7 dias)</span>
          <button onClick={limparFiltroAtrasado} className="ml-auto flex items-center gap-1 font-semibold hover:opacity-75">
            <FiX size={14} /> Limpar
          </button>
        </div>
      )}

      {erro && <p className="error-banner">{erro}</p>}

      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="table-head">
            <tr>
              <th className="whitespace-nowrap px-3 py-2">Data do mês</th>
              <th className="whitespace-nowrap px-3 py-2">Participante ID</th>
              <th className="whitespace-nowrap px-3 py-2">Protocolo</th>
              <th className="whitespace-nowrap px-3 py-2">Estudo</th>
              <th className="whitespace-nowrap px-3 py-2">Visita</th>
              <th className="whitespace-nowrap px-3 py-2">Accession Number</th>
              <th className="whitespace-nowrap px-3 py-2">AWB</th>
              <th className="whitespace-nowrap px-3 py-2">Data Agendamento</th>
              <th className="whitespace-nowrap px-3 py-2">Data da Coleta</th>
              <th className="whitespace-nowrap px-3 py-2">Tipo de Transporte</th>
              <th className="whitespace-nowrap px-3 py-2">Data Embarque</th>
              <th className="whitespace-nowrap px-3 py-2">Courier</th>
              <th className="whitespace-nowrap px-3 py-2">Mês</th>
              <th className="whitespace-nowrap px-3 py-2">Ano</th>
              <th className="whitespace-nowrap px-3 py-2">Mês-Ano</th>
              <th className="whitespace-nowrap px-3 py-2">Qtd. AWB</th>
              <th className="whitespace-nowrap px-3 py-2">Lead Time (dias)</th>
              <th className="whitespace-nowrap px-3 py-2">Status Embarque</th>
              <th className="whitespace-nowrap px-3 py-2">Observações</th>
              <th className="px-3 py-2"></th>
            </tr>
          </thead>
          <tbody className="text-gray-800 dark:text-gray-200">
            {result?.data.map((r) => (
              <tr key={r.id} className="table-row">
                <td className="whitespace-nowrap px-3 py-2">{r.dataRegistro?.slice(0, 10)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.participante?.codigoParticipante ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.estudo?.protocolo ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.estudo?.nome ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.visita}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.accessionNumber ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.awb}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.dataAgendamento?.slice(0, 10)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.dataColeta?.slice(0, 10)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.tipoTransporte}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.dataEmbarque?.slice(0, 10) ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.courier?.nome ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{mesDe(r.dataRegistro)}</td>
                <td className="whitespace-nowrap px-3 py-2">{anoDe(r.dataRegistro)}</td>
                <td className="whitespace-nowrap px-3 py-2">{mesAnoDe(r.dataRegistro)}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.qtdAwb}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.leadTimeDias ?? '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">{r.statusEmbarque}</td>
                <td className="max-w-[16rem] truncate px-3 py-2" title={r.observacoes ?? undefined}>
                  {r.observacoes ?? '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-right">
                  <Link href={`/registros-amostra/${r.id}`} className="link-action mr-3">
                    Editar
                  </Link>
                  {podeExcluir && (
                    <button onClick={() => remover(r.id)} className="link-danger">
                      Excluir
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {result?.data.length === 0 && (
              <tr>
                <td colSpan={20} className="px-3 py-6 text-center text-gray-400 dark:text-gray-500">
                  Nenhum registro encontrado
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {result && result.meta.totalPages > 1 && (
        <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="btn-secondary">
            Anterior
          </button>
          <span>
            Página {result.meta.page} de {result.meta.totalPages}
          </span>
          <button disabled={page >= result.meta.totalPages} onClick={() => setPage((p) => p + 1)} className="btn-secondary">
            Próxima
          </button>
        </div>
      )}
    </div>
  );
}
