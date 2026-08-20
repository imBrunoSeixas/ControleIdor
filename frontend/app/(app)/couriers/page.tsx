'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { useToast } from '@/lib/toast-context';
import { useConfirm } from '@/lib/confirm-context';
import { Courier, PaginatedResult } from '@/lib/types';

export default function CouriersPage() {
  const { usuario } = useAuth();
  const { showToast } = useToast();
  const confirmar = useConfirm();
  const podeEditar = usuario?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<PaginatedResult<Courier> | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = () => {
    api
      .get<PaginatedResult<Courier>>('/couriers', { search: search || undefined, page, limit: 10 })
      .then(setResult)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar couriers'));
  };

  useEffect(carregar, [search, page]);

  const remover = async (id: string) => {
    const ok = await confirmar('Excluir este courier?', { danger: true, confirmLabel: 'Excluir' });
    if (!ok) return;
    try {
      await api.delete(`/couriers/${id}`);
      showToast('Courier excluído com sucesso', 'success');
      carregar();
    } catch (e) {
      showToast(e instanceof ApiError ? e.message : 'Erro ao excluir', 'error');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Couriers</h1>
        {podeEditar && (
          <Link href="/couriers/novo" className="btn-primary">
            Novo courier
          </Link>
        )}
      </div>

      <input
        placeholder="Buscar por nome"
        value={search}
        onChange={(e) => {
          setPage(1);
          setSearch(e.target.value);
        }}
        className="field-input w-auto py-1.5 text-sm"
      />

      {erro && <p className="error-banner">{erro}</p>}

      <div className="panel overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-4 py-2">Nome</th>
              <th className="px-4 py-2">Contato</th>
              <th className="px-4 py-2">Ativo</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody className="text-gray-800 dark:text-gray-200">
            {result?.data.map((c) => (
              <tr key={c.id} className="table-row">
                <td className="px-4 py-2">{c.nome}</td>
                <td className="px-4 py-2">{c.contato ?? '—'}</td>
                <td className="px-4 py-2">{c.ativo ? 'Sim' : 'Não'}</td>
                <td className="px-4 py-2 text-right">
                  {podeEditar && (
                    <>
                      <Link href={`/couriers/${c.id}`} className="link-action mr-3">
                        Editar
                      </Link>
                      <button onClick={() => remover(c.id)} className="link-danger">
                        Excluir
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {result?.data.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-gray-400 dark:text-gray-500">
                  Nenhum courier encontrado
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
