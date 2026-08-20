'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { RegistroAmostra } from '@/lib/types';
import { limparPayload, RegistroAmostraForm, RegistroAmostraFormValues } from '../RegistroAmostraForm';

export default function EditarRegistroAmostraPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [registro, setRegistro] = useState<RegistroAmostra | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<RegistroAmostra>(`/registros-amostra/${id}`)
      .then(setRegistro)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar registro'));
  }, [id]);

  const onSubmit = async (values: RegistroAmostraFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.patch<RegistroAmostra>(`/registros-amostra/${id}`, limparPayload(values));
      router.push('/registros-amostra');
    } catch (e) {
      setErro(e instanceof ApiError ? [e.message, ...(e.details ?? [])].join(' — ') : 'Erro ao salvar registro');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Editar registro de amostra</h1>
      {erro && <p className="error-banner">{erro}</p>}
      {registro && <RegistroAmostraForm registro={registro} onSubmit={onSubmit} submitting={submitting} />}
    </div>
  );
}
