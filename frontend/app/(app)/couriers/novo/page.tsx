'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Courier } from '@/lib/types';
import { CourierForm, CourierFormValues } from '../CourierForm';

export default function NovoCourierPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const onSubmit = async (values: CourierFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.post<Courier>('/couriers', values);
      router.push('/couriers');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao criar courier');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Novo courier</h1>
      {erro && <p className="error-banner">{erro}</p>}
      <CourierForm onSubmit={onSubmit} submitting={submitting} />
    </div>
  );
}
