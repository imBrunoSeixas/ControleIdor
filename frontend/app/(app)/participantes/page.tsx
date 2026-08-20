'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { useConfirm } from '@/lib/confirm-context';
import { Estudo, PaginatedResult, Participante } from '@/lib/types';

export default function ParticipantesPage() {
  const { usuario } = useAuth();
  const { showToast } = useToast();
  const confirmar = useConfirm();
  const podeExcluir = usuario?.role === 'ADMIN' || usuario?.role === 'COORDENADOR';

  const [search, setSearch] = useState('');
  const [estudoId, setEstudoId] = useState('');
  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedResult<Participante> | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api.get<PaginatedResult<Estudo>>('/estudos', { limit: 100 }).then((r) => setEstudos(r.data));
  }, []);

  const carregar = () => {
    api
      .get<PaginatedResult<Participante>>('/participantes', {
        search: search || undefined,
        estudoId: estudoId || undefined,
        page,
        limit: 10,
      })
      .then(setResult)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar participantes'));
  };

  useEffect(carregar, [search, estudoId, page]);

  const remover = async (id: string) => {
    const ok = await confirmar('Excluir este participante?', { danger: true, confirmLabel: 'Excluir' });
    if (!ok) return;
    try {
      await api.delete(`/participantes/${id}`);
      showToast('Participante excluído com sucesso', 'success');
      carregar();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : 'Erro ao excluir', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Participantes</h1>
        <Link href="/participantes/novo" className="btn-primary">
          Novo participante
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          placeholder="Buscar por código"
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
      </div>

      {erro && <p className="error-banner">{erro}</p>}

      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-4 py-2">Código</th>
              <th className="px-4 py-2">Estudo</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="text-gray-800 dark:text-gray-200">
            {result?.data.map((p) => (
              <tr key={p.id} className="table-row">
                <td className="px-4 py-2">{p.codigoParticipante}</td>
                <td className="px-4 py-2">{p.estudo?.nome ?? '—'}</td>
                <td className="px-4 py-2 text-right">
                  <Link href={`/participantes/${p.id}`} className="link-action mr-3">
                    Editar
                  </Link>
                  {podeExcluir && (
                    <button onClick={() => remover(p.id)} className="link-danger">
                      Excluir
                    </button>
                  )}
                </td>
              </tr>
            ))}
            {result?.data.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-gray-400 dark:text-gray-500">
                  Nenhum participante encontrado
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
