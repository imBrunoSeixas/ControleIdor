export type Role = 'ADMIN' | 'COORDENADOR' | 'OPERADOR';
export type EstudoStatus = 'ATIVO' | 'ENCERRADO' | 'PAUSADO';
export type TipoTransporte = 'AMBIENTE' | 'REFRIGERADA' | 'CONGELADO' | 'AMBIENTE_CONGELADO';
export type StatusEmbarque = 'ENVIADO' | 'NAO_ENVIADO' | 'PENDENTE';

export interface ResultadoImportacao {
  totalLinhas: number;
  sucesso: number;
  falhas: number;
  erros: { linha: number; erro: string }[];
}

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  role: Role;
  ativo: boolean;
}

export interface Estudo {
  id: string;
  nome: string;
  protocolo: string;
  status: EstudoStatus;
  observacoes: string | null;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Courier {
  id: string;
  nome: string;
  contato: string | null;
  ativo: boolean;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Participante {
  id: string;
  codigoParticipante: string;
  estudoId: string;
  estudo?: Estudo;
  criadoEm: string;
  atualizadoEm: string;
}

export interface RegistroAmostra {
  id: string;
  dataRegistro: string;
  participanteId: string;
  estudoId: string;
  visita: string;
  accessionNumber: string | null;
  awb: string;
  qtdAwb: number;
  dataAgendamento: string;
  dataColeta: string;
  tipoTransporte: TipoTransporte;
  dataEmbarque: string | null;
  courierId: string | null;
  statusEmbarque: StatusEmbarque;
  leadTimeDias: number | null;
  observacoes: string | null;
  criadoPorId: string | null;
  criadoEm: string;
  atualizadoEm: string;
  estudo?: Estudo;
  participante?: Participante;
  courier?: Courier | null;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface DashboardResumo {
  totalRegistros: number;
  totalAwbs: number;
  participantesDistintos: number;
  estudosAtivos: number;
  couriersAtivos: number;
  leadTimeMedioDias: number | null;
  amostrasAtrasadas: number;
}

export interface IndicadorDiario {
  data: string;
  diaDaSemana: string;
  registros: number;
  awbs: number;
  participantesDistintos: number;
  estudosDistintos: number;
  leadTimeMedioDias: number | null;
}

export interface IndicadorMensal {
  mes: string;
  registros: number;
  awbs: number;
  participantesDistintos: number;
  estudosDistintos: number;
  leadTimeMedioDias: number | null;
  mediaAwbPorRegistro: number;
}

export interface IndicadorPorEstudo {
  estudoId: string;
  nome: string;
  protocolo: string;
  registros: number;
  awbs: number;
  participantes: number;
  percentualVolume: number;
  leadTimeMedioDias: number | null;
}

export interface IndicadorPorCourier {
  courierId: string;
  nome: string;
  registros: number;
  awbs: number;
  participantes: number;
  percentualVolume: number;
  leadTimeMedioDias: number | null;
}
