'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Estudo } from '@/lib/types';
import { EstudoForm, EstudoFormValues } from '../EstudoForm';

export default function EditarEstudoPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [estudo, setEstudo] = useState<Estudo | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Estudo>(`/estudos/${id}`)
      .then(setEstudo)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar estudo'));
  }, [id]);

  const onSubmit = async (values: EstudoFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.patch<Estudo>(`/estudos/${id}`, values);
      router.push('/estudos');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao salvar estudo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Editar estudo</h1>
      {erro && <p className="error-banner">{erro}</p>}
      {estudo && <EstudoForm estudo={estudo} onSubmit={onSubmit} submitting={submitting} />}
    </div>
  );
}
