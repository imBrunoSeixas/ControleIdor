'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { api } from '@/lib/api';
import { Courier, Estudo, PaginatedResult, RegistroAmostra } from '@/lib/types';

const schema = z
  .object({
    dataRegistro: z.string().min(1, 'Obrigatório'),
    estudoId: z.string().uuid('Selecione um estudo'),
    participanteCodigo: z.string().min(1, 'Obrigatório'),
    visita: z.string().min(1, 'Obrigatório'),
    accessionNumber: z.string().optional(),
    awb: z.string().min(1, 'Obrigatório'),
    dataAgendamento: z.string().min(1, 'Obrigatório'),
    dataColeta: z.string().min(1, 'Obrigatório'),
    tipoTransporte: z.string().min(1, 'Obrigatório'),
    dataEmbarque: z.string().optional(),
    courierId: z.string().optional(),
    statusEmbarque: z.string().min(1, 'Obrigatório'),
    observacoes: z.string().optional(),
  })
  .refine((data) => data.statusEmbarque !== 'ENVIADO' || !!data.courierId, {
    message: 'Courier é obrigatório quando o status é ENVIADO',
    path: ['courierId'],
  });

export type RegistroAmostraFormValues = z.infer<typeof schema>;

const TIPO_TRANSPORTE = ['AMBIENTE', 'REFRIGERADA', 'CONGELADO', 'AMBIENTE_CONGELADO'];
const STATUS_EMBARQUE = ['NAO_ENVIADO', 'PENDENTE', 'ENVIADO'];

function toDateInput(value?: string | null) {
  return value ? value.slice(0, 10) : '';
}

/** Remove campos opcionais vazios antes de enviar ao backend (evita falhar @IsUUID/@IsDateString em ""). */
export function limparPayload(values: RegistroAmostraFormValues) {
  const payload: Record<string, unknown> = { ...values };
  for (const key of ['accessionNumber', 'dataEmbarque', 'courierId', 'observacoes']) {
    if (!payload[key]) delete payload[key];
  }
  return payload;
}

export function RegistroAmostraForm({
  registro,
  onSubmit,
  submitting,
}: {
  registro?: RegistroAmostra;
  onSubmit: (values: RegistroAmostraFormValues) => void;
  submitting: boolean;
}) {
  const router = useRouter();
  const [estudos, setEstudos] = useState<Estudo[]>([]);
  const [couriers, setCouriers] = useState<Courier[]>([]);

  useEffect(() => {
    api.get<PaginatedResult<Estudo>>('/estudos', { limit: 100 }).then((r) => setEstudos(r.data));
    api.get<PaginatedResult<Courier>>('/couriers', { limit: 100, ativo: true }).then((r) => setCouriers(r.data));
  }, []);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistroAmostraFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      dataRegistro: toDateInput(registro?.dataRegistro) || new Date().toISOString().slice(0, 10),
      estudoId: registro?.estudoId ?? '',
      participanteCodigo: registro?.participante?.codigoParticipante ?? '',
      visita: registro?.visita ?? '',
      accessionNumber: registro?.accessionNumber ?? '',
      awb: registro?.awb ?? '',
      dataAgendamento: toDateInput(registro?.dataAgendamento),
      dataColeta: toDateInput(registro?.dataColeta) || new Date().toISOString().slice(0, 10),
      tipoTransporte: registro?.tipoTransporte ?? 'AMBIENTE',
      dataEmbarque: toDateInput(registro?.dataEmbarque),
      courierId: registro?.courierId ?? '',
      statusEmbarque: registro?.statusEmbarque ?? 'NAO_ENVIADO',
      observacoes: registro?.observacoes ?? '',
    },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
      <div>
        <label className="field-label">Data do registro</label>
        <input type="date" {...register('dataRegistro')} className="field-input" />
        {errors.dataRegistro && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.dataRegistro.message}</p>}
      </div>

      <div>
        <label className="field-label">Visita</label>
        <input placeholder="C10D1" {...register('visita')} className="field-input" />
        {errors.visita && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.visita.message}</p>}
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

      <div>
        <label className="field-label">Participante</label>
        <input placeholder="E0704004" {...register('participanteCodigo')} className="field-input" />
        {errors.participanteCodigo && (
          <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.participanteCodigo.message}</p>
        )}
      </div>

      <div className="sm:col-span-2">
        <label className="field-label">AWB</label>
        <input placeholder="Predicine: 620X111/LC: 620X222" {...register('awb')} className="field-input" />
        {errors.awb && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.awb.message}</p>}
      </div>

      <div className="sm:col-span-2">
        <label className="field-label">Accession number(s) (opcional)</label>
        <input placeholder="AC123/AC456" {...register('accessionNumber')} className="field-input" />
      </div>

      <div>
        <label className="field-label">Data de agendamento</label>
        <input type="date" {...register('dataAgendamento')} className="field-input" />
        {errors.dataAgendamento && (
          <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.dataAgendamento.message}</p>
        )}
      </div>

      <div>
        <label className="field-label">Data da coleta</label>
        <input type="date" {...register('dataColeta')} className="field-input" />
        {errors.dataColeta && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.dataColeta.message}</p>}
      </div>

      <div>
        <label className="field-label">Tipo de transporte</label>
        <select {...register('tipoTransporte')} className="field-input">
          {TIPO_TRANSPORTE.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="field-label">Status do embarque</label>
        <select {...register('statusEmbarque')} className="field-input">
          {STATUS_EMBARQUE.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="field-label">Data de embarque</label>
        <input type="date" {...register('dataEmbarque')} className="field-input" />
      </div>

      <div>
        <label className="field-label">Courier</label>
        <select {...register('courierId')} className="field-input">
          <option value="">Selecione...</option>
          {couriers.map((c) => (
            <option key={c.id} value={c.id}>
              {c.nome}
            </option>
          ))}
        </select>
        {errors.courierId && <p className="mt-1 text-sm text-red-500 dark:text-red-400">{errors.courierId.message}</p>}
      </div>

      <div className="sm:col-span-2">
        <label className="field-label">Observações</label>
        <textarea {...register('observacoes')} rows={3} className="field-input" />
      </div>

      <div className="flex gap-3 sm:col-span-2">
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
