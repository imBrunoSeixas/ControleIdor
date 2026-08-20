'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { RegistroAmostra } from '@/lib/types';
import { limparPayload, RegistroAmostraForm, RegistroAmostraFormValues } from '../RegistroAmostraForm';

export default function NovoRegistroAmostraPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const onSubmit = async (values: RegistroAmostraFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.post<RegistroAmostra>('/registros-amostra', limparPayload(values));
      router.push('/registros-amostra');
    } catch (e) {
      setErro(e instanceof ApiError ? [e.message, ...(e.details ?? [])].join(' — ') : 'Erro ao criar registro');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Novo registro de amostra</h1>
      {erro && <p className="error-banner">{erro}</p>}
      <RegistroAmostraForm onSubmit={onSubmit} submitting={submitting} />
    </div>
  );
}
