'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Estudo, PaginatedResult, Participante } from '@/lib/types';

const schema = z.object({
  codigoParticipante: z.string().min(1, 'Obrigatório'),
  estudoId: z.string().uuid('Selecione um estudo'),
});

export type ParticipanteFormValues = z.infer<typeof schema>;

export function ParticipanteForm({
  participante,
  onSubmit,
  submitting,
}: {
  participante?: Participante;
  onSubmit: (values: ParticipanteFormValues) => void;
  submitting: boolean;
}) {
  const router = useRouter();
  const [estudos, setEstudos] = useState<Estudo[]>([]);

  useEffect(() => {
    api.get<PaginatedResult<Estudo>>('/estudos', { limit: 100 }).then((r) => setEstudos(r.data));
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ParticipanteFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      codigoParticipante: participante?.codigoParticipante ?? '',
      estudoId: participante?.estudoId ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
      <div>
        <label className="field-label">Código do participante</label>
        <input {...register('codigoParticipante')} className="field-input" />
        {errors.codigoParticipante && (
          <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.codigoParticipante.message}</p>
        )}
      </div>
      <div>
        <label className="field-label">Estudo</label>
        <select {...register('estudoId')} className="field-input">
          <option value="">Selecione...</option>
          {estudos.map((e) => (
            <option key={e.id} value={e.id}>
              {e.nome} ({e.protocolo})
            </option>
          ))}
        </select>
        {errors.estudoId && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.estudoId.message}</p>}
      </div>
      <div className="flex gap-3">
        <button type="submit" disabled={submitting} className="btn-primary">
          {submitting ? 'Salvando...' : 'Salvar'}
        </button>
        <button type="button" onClick={() => router.back()} className="btn-secondary">
          Cancelar
        </button>
      </div>
    </form>
  );
}
