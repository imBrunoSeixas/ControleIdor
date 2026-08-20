'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Estudo } from '@/lib/types';
import { EstudoForm, EstudoFormValues } from '../EstudoForm';

export default function NovoEstudoPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const onSubmit = async (values: EstudoFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.post<Estudo>('/estudos', values);
      router.push('/estudos');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao criar estudo');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Novo estudo</h1>
      {erro && <p className="error-banner">{erro}</p>}
      <EstudoForm onSubmit={onSubmit} submitting={submitting} />
    </div>
  );
}
