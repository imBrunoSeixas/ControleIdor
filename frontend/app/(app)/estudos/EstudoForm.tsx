'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Estudo, EstudoStatus } from '@/lib/types';

const schema = z.object({
  nome: z.string().min(1, 'Obrigatório'),
  protocolo: z.string().min(1, 'Obrigatório'),
  status: z.string().min(1, 'Obrigatório'),
  observacoes: z.string().optional(),
});

export type EstudoFormValues = z.infer<typeof schema>;

const STATUS_OPTIONS: EstudoStatus[] = ['ATIVO', 'ENCERRADO', 'PAUSADO'];

export function EstudoForm({
  estudo,
  onSubmit,
  submitting,
}: {
  estudo?: Estudo;
  onSubmit: (values: EstudoFormValues) => void;
  submitting: boolean;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<EstudoFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: estudo?.nome ?? '',
      protocolo: estudo?.protocolo ?? '',
      status: estudo?.status ?? 'ATIVO',
      observacoes: estudo?.observacoes ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-lg space-y-4">
      <div>
        <label className="field-label">Nome</label>
        <input {...register('nome')} className="field-input" />
        {errors.nome && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.nome.message}</p>}
      </div>
      <div>
        <label className="field-label">Protocolo</label>
        <input {...register('protocolo')} className="field-input" />
        {errors.protocolo && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.protocolo.message}</p>}
      </div>
      <div>
        <label className="field-label">Status</label>
        <select {...register('status')} className="field-input">
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="field-label">Observações</label>
        <textarea {...register('observacoes')} rows={3} className="field-input" />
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
