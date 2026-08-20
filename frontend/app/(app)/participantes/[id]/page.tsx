'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, ApiError } from '@/lib/api';
import { Participante } from '@/lib/types';
import { ParticipanteForm, ParticipanteFormValues } from '../ParticipanteForm';

export default function EditarParticipantePage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const [participante, setParticipante] = useState<Participante | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<Participante>(`/participantes/${id}`)
      .then(setParticipante)
      .catch((e) => setErro(e instanceof ApiError ? e.message : 'Erro ao carregar participante'));
  }, [id]);

  const onSubmit = async (values: ParticipanteFormValues) => {
    setSubmitting(true);
    setErro(null);
    try {
      await api.patch<Participante>(`/participantes/${id}`, values);
      router.push('/participantes');
    } catch (e) {
      setErro(e instanceof ApiError ? e.message : 'Erro ao salvar participante');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Editar participante</h1>
      {erro && <p className="error-banner">{erro}</p>}
      {participante && <ParticipanteForm participante={participante} onSubmit={onSubmit} submitting={submitting} />}
    </div>
  );
}
