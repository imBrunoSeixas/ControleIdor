import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma, StatusEmbarque, TipoTransporte } from '@prisma/client';
import * as XLSX from 'xlsx';
import { PrismaService } from '../prisma/prisma.service';
import { paginate, paginationSkip } from '../common/pagination.util';
import { calcularLeadTimeDias, calcularQtdAwb, dataLimiteAtraso } from './registros-amostra.utils';
import { gerarCsvRegistrosAmostra } from './registros-amostra-csv.util';
import { normalizarEnum, normalizarLinha, parseCsvTexto, parseDataPlanilha } from './registros-amostra-import.util';
import { CreateRegistroAmostraDto } from './dto/create-registro-amostra.dto';
import { UpdateRegistroAmostraDto } from './dto/update-registro-amostra.dto';
import { QueryRegistroAmostraDto } from './dto/query-registro-amostra.dto';

export interface ResultadoImportacao {
  totalLinhas: number;
  sucesso: number;
  falhas: number;
  erros: { linha: number; erro: string }[];
}

const include = { estudo: true, participante: true, courier: true } satisfies Prisma.RegistroAmostraInclude;

@Injectable()
export class RegistrosAmostraService {
  private readonly logger = new Logger(RegistrosAmostraService.name);

  constructor(private readonly prisma: PrismaService) {}

  private buildWhere(query: QueryRegistroAmostraDto): Prisma.RegistroAmostraWhereInput {
    return {
      estudoId: query.estudoId,
      courierId: query.courierId,
      participanteId: query.participanteId,
      statusEmbarque: query.statusEmbarque,
      ...((query.dataInicio || query.dataFim) && {
        dataAgendamento: {
          ...(query.dataInicio && { gte: new Date(query.dataInicio) }),
          ...(query.dataFim && { lte: new Date(query.dataFim) }),
        },
      }),
      ...(query.atrasado && {
        statusEmbarque: query.statusEmbarque ?? { not: StatusEmbarque.ENVIADO },
        dataAgendamento: { lt: dataLimiteAtraso() },
      }),
      ...(query.search && {
        OR: [
          { accessionNumber: { contains: query.search, mode: 'insensitive' } },
          { awb: { contains: query.search, mode: 'insensitive' } },
          { participante: { codigoParticipante: { contains: query.search, mode: 'insensitive' } } },
        ],
      }),
    };
  }

  private async validarEstudoECourier(estudoId: string, courierId?: string | null) {
    const [estudo, courier] = await Promise.all([
      this.prisma.estudo.findUnique({ where: { id: estudoId } }),
      courierId ? this.prisma.courier.findUnique({ where: { id: courierId } }) : Promise.resolve(undefined),
    ]);
    if (!estudo) throw new NotFoundException('Estudo não encontrado');
    if (courierId && !courier) throw new NotFoundException('Courier não encontrado');
  }

  /** Encontra o participante pelo código dentro do estudo, ou cria se ainda não existir. */
  private async resolverParticipante(estudoId: string, codigo: string, cache?: Map<string, string>): Promise<string> {
    const chave = `${estudoId}|${codigo}`;
    const emCache = cache?.get(chave);
    if (emCache) return emCache;

    let participante = await this.prisma.participante.findUnique({
      where: { estudoId_codigoParticipante: { estudoId, codigoParticipante: codigo } },
    });
    if (!participante) {
      participante = await this.prisma.participante.create({ data: { estudoId, codigoParticipante: codigo } });
    }
    cache?.set(chave, participante.id);
    return participante.id;
  }

  async create(dto: CreateRegistroAmostraDto, criadoPorId: string) {
    await this.validarEstudoECourier(dto.estudoId, dto.courierId);

    if (dto.statusEmbarque === StatusEmbarque.ENVIADO && !dto.courierId) {
      throw new BadRequestException('courierId é obrigatório quando statusEmbarque = ENVIADO');
    }

    const participanteId = await this.resolverParticipante(dto.estudoId, dto.participanteCodigo);
    const dataAgendamento = new Date(dto.dataAgendamento);
    const dataColeta = new Date(dto.dataColeta);
    const dataEmbarque = dto.dataEmbarque ? new Date(dto.dataEmbarque) : null;

    return this.prisma.registroAmostra.create({
      data: {
        dataRegistro: new Date(dto.dataRegistro),
        participanteId,
        estudoId: dto.estudoId,
        visita: dto.visita,
        accessionNumber: dto.accessionNumber || null,
        awb: dto.awb,
        qtdAwb: calcularQtdAwb(dto.accessionNumber, dto.awb),
        dataAgendamento,
        dataColeta,
        tipoTransporte: dto.tipoTransporte,
        dataEmbarque,
        courierId: dto.courierId,
        statusEmbarque: dto.statusEmbarque,
        leadTimeDias: calcularLeadTimeDias(dataColeta, dataEmbarque),
        observacoes: dto.observacoes,
        criadoPorId,
      },
      include,
    });
  }

  async findAll(query: QueryRegistroAmostraDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const where = this.buildWhere(query);

    const [data, total] = await this.prisma.$transaction([
      this.prisma.registroAmostra.findMany({
        where,
        include,
        skip: paginationSkip(page, limit),
        take: limit,
        orderBy: {
          [query.sortBy ?? 'dataRegistro']: query.sortOrder ?? 'desc',
        } as Prisma.RegistroAmostraOrderByWithRelationInput,
      }),
      this.prisma.registroAmostra.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const registro = await this.prisma.registroAmostra.findUnique({ where: { id }, include });
    if (!registro) throw new NotFoundException('Registro de amostra não encontrado');
    return registro;
  }

  async update(id: string, dto: UpdateRegistroAmostraDto) {
    const atual = await this.findOne(id);
    const { participanteCodigo, ...resto } = dto;

    const estudoId = resto.estudoId ?? atual.estudoId;
    const courierId = resto.courierId !== undefined ? resto.courierId : atual.courierId;
    await this.validarEstudoECourier(estudoId, courierId);

    const statusEmbarque = resto.statusEmbarque ?? atual.statusEmbarque;
    if (statusEmbarque === StatusEmbarque.ENVIADO && !courierId) {
      throw new BadRequestException('courierId é obrigatório quando statusEmbarque = ENVIADO');
    }

    const participanteId = participanteCodigo
      ? await this.resolverParticipante(estudoId, participanteCodigo)
      : atual.participanteId;

    const accessionNumber = resto.accessionNumber ?? atual.accessionNumber;
    const awb = resto.awb ?? atual.awb;
    const dataAgendamento = resto.dataAgendamento ? new Date(resto.dataAgendamento) : atual.dataAgendamento;
    const dataColeta = resto.dataColeta ? new Date(resto.dataColeta) : atual.dataColeta;
    const dataEmbarque =
      resto.dataEmbarque !== undefined ? (resto.dataEmbarque ? new Date(resto.dataEmbarque) : null) : atual.dataEmbarque;

    return this.prisma.registroAmostra.update({
      where: { id },
      data: {
        ...resto,
        estudoId,
        participanteId,
        courierId,
        statusEmbarque,
        dataRegistro: resto.dataRegistro ? new Date(resto.dataRegistro) : undefined,
        dataAgendamento,
        dataColeta,
        dataEmbarque,
        accessionNumber,
        awb,
        qtdAwb: calcularQtdAwb(accessionNumber, awb),
        leadTimeDias: calcularLeadTimeDias(dataColeta, dataEmbarque),
      },
      include,
    });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.registroAmostra.delete({ where: { id } });
  }

  async exportarCsv(query: QueryRegistroAmostraDto): Promise<string> {
    const where = this.buildWhere(query);
    const registros = await this.prisma.registroAmostra.findMany({
      where,
      include,
      orderBy: { dataRegistro: 'desc' },
    });
    return gerarCsvRegistrosAmostra(registros);
  }

  /**
   * Importa registros em lote a partir de uma planilha (.xlsx/.csv) com as colunas da BASE_AMOSTRAS.
   * Resolve/cria Estudo (por protocolo), Participante (por código dentro do estudo) e Courier (por nome)
   * automaticamente, já que a planilha é o histórico original — bloquear a importação inteira por uma
   * referência faltante seria pior do que criar o registro básico e deixar o usuário completar depois.
   * Processa linha a linha e segue mesmo se uma linha falhar, reportando os erros ao final.
   */
  async importarPlanilha(buffer: Buffer, nomeArquivo: string, criadoPorId: string): Promise<ResultadoImportacao> {
    // Para .csv usamos um parser próprio: o parser CSV da lib xlsx adivinha encoding/tipo de data
    // e corrompe acentos ("mês" -> "mÃªs") e reformata datas incorretamente ("2026-08-15" -> "8/14/26").
    // Para .xlsx/.xls (binário real) a lib xlsx é confiável, inclusive para células de data nativas do Excel.
    let linhasBrutas: Record<string, unknown>[];
    if (nomeArquivo.toLowerCase().endsWith('.csv')) {
      linhasBrutas = parseCsvTexto(buffer.toString('utf-8'));
    } else {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      linhasBrutas = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
        defval: '',
        raw: false,
        dateNF: 'yyyy-mm-dd',
      });
    }

    const estudoPorProtocolo = new Map<string, string>();
    const participantesCache = new Map<string, string>();
    const courierPorNome = new Map<string, string>();
    const erros: { linha: number; erro: string }[] = [];
    let sucesso = 0;

    for (let i = 0; i < linhasBrutas.length; i++) {
      const numeroLinha = i + 2; // +1 (índice -> 1-based) +1 (linha de cabeçalho)
      const linha = normalizarLinha(linhasBrutas[i]);

      try {
        if (
          !linha.dataRegistro ||
          !linha.participanteId ||
          !linha.protocolo ||
          !linha.visita ||
          !linha.awb ||
          !linha.dataAgendamento ||
          !linha.dataColeta ||
          !linha.tipoTransporte ||
          !linha.statusEmbarque
        ) {
          throw new Error(
            'Campos obrigatórios ausentes (Data do mês, Participante ID, Protocolo, Visita, AWB, Data Agendamento, Data da Coleta, Tipo de Transporte, Status Embarque)',
          );
        }

        const dataRegistro = parseDataPlanilha(linha.dataRegistro);
        const dataAgendamento = parseDataPlanilha(linha.dataAgendamento);
        const dataColeta = parseDataPlanilha(linha.dataColeta);
        if (!dataRegistro) throw new Error(`Data do mês inválida: "${linha.dataRegistro}"`);
        if (!dataAgendamento) throw new Error(`Data Agendamento inválida: "${linha.dataAgendamento}"`);
        if (!dataColeta) throw new Error(`Data da Coleta inválida: "${linha.dataColeta}"`);
        const dataEmbarque = linha.dataEmbarque ? parseDataPlanilha(linha.dataEmbarque) : null;
        if (linha.dataEmbarque && !dataEmbarque) throw new Error(`Data Embarque inválida: "${linha.dataEmbarque}"`);

        const tipoTransporte = normalizarEnum(linha.tipoTransporte, Object.values(TipoTransporte));
        if (!tipoTransporte) throw new Error(`Tipo de Transporte inválido: "${linha.tipoTransporte}"`);

        const statusEmbarque = normalizarEnum(linha.statusEmbarque, Object.values(StatusEmbarque));
        if (!statusEmbarque) throw new Error(`Status Embarque inválido: "${linha.statusEmbarque}"`);

        let estudoId = estudoPorProtocolo.get(linha.protocolo);
        if (!estudoId) {
          let estudo = await this.prisma.estudo.findFirst({ where: { protocolo: linha.protocolo } });
          if (!estudo) {
            estudo = await this.prisma.estudo.create({
              data: { protocolo: linha.protocolo, nome: linha.estudoNome || linha.protocolo, status: 'ATIVO' },
            });
          }
          estudoId = estudo.id;
          estudoPorProtocolo.set(linha.protocolo, estudoId);
        }

        const participanteId = await this.resolverParticipante(estudoId, linha.participanteId, participantesCache);

        let courierId: string | null = null;
        if (linha.courier) {
          const chaveCourier = linha.courier.toLowerCase();
          courierId = courierPorNome.get(chaveCourier) ?? null;
          if (!courierId) {
            let courier = await this.prisma.courier.findFirst({
              where: { nome: { equals: linha.courier, mode: 'insensitive' } },
            });
            if (!courier) {
              courier = await this.prisma.courier.create({ data: { nome: linha.courier } });
            }
            courierId = courier.id;
            courierPorNome.set(chaveCourier, courierId);
          }
        }

        if (statusEmbarque === StatusEmbarque.ENVIADO && !courierId) {
          throw new Error('Courier é obrigatório quando Status Embarque = ENVIADO');
        }

        await this.prisma.registroAmostra.create({
          data: {
            dataRegistro,
            participanteId,
            estudoId,
            visita: linha.visita,
            accessionNumber: linha.accessionNumber || null,
            awb: linha.awb,
            qtdAwb: calcularQtdAwb(linha.accessionNumber, linha.awb),
            dataAgendamento,
            dataColeta,
            tipoTransporte,
            dataEmbarque,
            courierId,
            statusEmbarque,
            leadTimeDias: calcularLeadTimeDias(dataColeta, dataEmbarque),
            observacoes: linha.observacoes || null,
            criadoPorId,
          },
        });
        sucesso++;
      } catch (err) {
        const mensagem = err instanceof Error ? err.message : 'Erro desconhecido';
        erros.push({ linha: numeroLinha, erro: mensagem });
      }
    }

    if (erros.length > 0) {
      this.logger.warn(`Importação concluída com ${erros.length} erro(s) de ${linhasBrutas.length} linha(s)`);
    }

    return { totalLinhas: linhasBrutas.length, sucesso, falhas: erros.length, erros };
  }
}
