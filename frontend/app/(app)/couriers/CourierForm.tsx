'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Courier } from '@/lib/types';

const schema = z.object({
  nome: z.string().min(1, 'Obrigatório'),
  contato: z.string().optional(),
  ativo: z.boolean(),
});

export type CourierFormValues = z.infer<typeof schema>;

export function CourierForm({
  courier,
  onSubmit,
  submitting,
}: {
  courier?: Courier;
  onSubmit: (values: CourierFormValues) => void;
  submitting: boolean;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CourierFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nome: courier?.nome ?? '',
      contato: courier?.contato ?? '',
      ativo: courier?.ativo ?? true,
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
        <label className="field-label">Contato</label>
        <input {...register('contato')} className="field-input" />
      </div>
      <div className="flex items-center gap-2">
        <input type="checkbox" {...register('ativo')} id="ativo" className="h-4 w-4" />
        <label htmlFor="ativo" className="text-sm text-gray-600 dark:text-gray-300">Ativo</label>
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
