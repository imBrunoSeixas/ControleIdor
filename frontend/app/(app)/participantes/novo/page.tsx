'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Participante } from '@/lib/types';
import { ParticipanteForm, ParticipanteFormValues } from '../ParticipanteForm';

export default function NovoParticipantePage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const onSubmit = async (values: ParticipanteFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.post<Participante>('/participantes', values);
      router.push('/participantes');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao criar participante');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Novo participante</h1>
      {erro && <p className="error-banner">{erro}</p>}
      <ParticipanteForm onSubmit={onSubmit} submitting={submitting} />
    </div>
  );
}
