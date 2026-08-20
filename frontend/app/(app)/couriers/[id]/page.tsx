'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Courier } from '@/lib/types';
import { CourierForm, CourierFormValues } from '../CourierForm';

export default function EditarCourierPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [courier, setCourier] = useState<Courier | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Courier>(`/couriers/${id}`)
      .then(setCourier)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar courier'));
  }, [id]);

  const onSubmit = async (values: CourierFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.patch<Courier>(`/couriers/${id}`, values);
      router.push('/couriers');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao salvar courier');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Editar courier</h1>
      {erro && <p className="error-banner">{erro}</p>}
      {courier && <CourierForm courier={courier} onSubmit={onSubmit} submitting={submitting} />}
    </div>
  );
}
