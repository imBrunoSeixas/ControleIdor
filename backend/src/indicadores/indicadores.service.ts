import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { dataLimiteAtraso } from '../registros-amostra/registros-amostra.utils';
import { QueryIndicadoresDto } from './dto/query-indicadores.dto';

const DIAS_SEMANA = [
  'domingo',
  'segunda-feira',
  'terça-feira',
  'quarta-feira',
  'quinta-feira',
  'sexta-feira',
  'sábado',
];

interface DiarioMensalRawRow {
  registros: bigint;
  awbs: bigint;
  participantesDistintos: bigint;
  estudosDistintos: bigint;
  leadTimeMedio: number | string | null;
}

@Injectable()
export class IndicadoresService {
  constructor(private readonly prisma: PrismaService) {}

  /** Filtro de data para queries via query builder do Prisma (resumo, por-estudo, por-courier). */
  private buildWherePrisma(query: QueryIndicadoresDto): Prisma.RegistroAmostraWhereInput {
    if (!query.dataInicio && !query.dataFim) return {};
    return {
      dataRegistro: {
        ...(query.dataInicio && { gte: new Date(query.dataInicio) }),
        ...(query.dataFim && { lte: new Date(query.dataFim) }),
      },
    };
  }

  /** Mesmo filtro, como fragmento SQL, para as queries raw (diario, mensal). */
  private buildWhereSql(query: QueryIndicadoresDto): Prisma.Sql {
    const condicoes: Prisma.Sql[] = [];
    if (query.dataInicio) {
      condicoes.push(Prisma.sql`"dataRegistro" >= ${new Date(query.dataInicio)}::date`);
    }
    if (query.dataFim) {
      condicoes.push(Prisma.sql`"dataRegistro" <= ${new Date(query.dataFim)}::date`);
    }
    return condicoes.length ? Prisma.join(condicoes, ' AND ') : Prisma.sql`TRUE`;
  }

  private leadTimeToNumber(v: number | string | null): number | null {
    return v === null ? null : Number(Number(v).toFixed(2));
  }

  async resumo(query: QueryIndicadoresDto) {
    const where = this.buildWherePrisma(query);

    const [agg, participantesDistintosRows, estudosAtivos, couriersAtivos, amostrasAtrasadas] = await Promise.all([
      this.prisma.registroAmostra.aggregate({
        where,
        _count: { _all: true },
        _sum: { qtdAwb: true },
        _avg: { leadTimeDias: true },
      }),
      this.prisma.registroAmostra.findMany({
        where,
        distinct: ['participanteId'],
        select: { participanteId: true },
      }),
      this.prisma.estudo.count({ where: { status: 'ATIVO' } }),
      this.prisma.courier.count({ where: { ativo: true } }),
      this.prisma.registroAmostra.count({
        where: { statusEmbarque: { not: 'ENVIADO' }, dataAgendamento: { lt: dataLimiteAtraso() } },
      }),
    ]);

    return {
      totalRegistros: agg._count._all,
      totalAwbs: agg._sum.qtdAwb ?? 0,
      participantesDistintos: participantesDistintosRows.length,
      estudosAtivos,
      couriersAtivos,
      leadTimeMedioDias: this.leadTimeToNumber(agg._avg.leadTimeDias),
      amostrasAtrasadas,
    };
  }

  async diario(query: QueryIndicadoresDto) {
    const where = this.buildWhereSql(query);
    const rows = await this.prisma.$queryRaw<Array<DiarioMensalRawRow & { data: Date }>>(Prisma.sql`
      SELECT
        "dataRegistro" AS data,
        COUNT(*) AS registros,
        COALESCE(SUM("qtdAwb"), 0) AS awbs,
        COUNT(DISTINCT "participanteId") AS "participantesDistintos",
        COUNT(DISTINCT "estudoId") AS "estudosDistintos",
        AVG("leadTimeDias") AS "leadTimeMedio"
      FROM registros_amostra
      WHERE ${where}
      GROUP BY "dataRegistro"
      ORDER BY "dataRegistro" ASC
    `);

    return rows.map((r) => ({
      data: r.data,
      diaDaSemana: DIAS_SEMANA[new Date(r.data).getUTCDay()],
      registros: Number(r.registros),
      awbs: Number(r.awbs),
      participantesDistintos: Number(r.participantesDistintos),
      estudosDistintos: Number(r.estudosDistintos),
      leadTimeMedioDias: this.leadTimeToNumber(r.leadTimeMedio),
    }));
  }

  async mensal(query: QueryIndicadoresDto) {
    const where = this.buildWhereSql(query);
    const rows = await this.prisma.$queryRaw<Array<DiarioMensalRawRow & { mes: Date }>>(Prisma.sql`
      SELECT
        DATE_TRUNC('month', "dataRegistro")::date AS mes,
        COUNT(*) AS registros,
        COALESCE(SUM("qtdAwb"), 0) AS awbs,
        COUNT(DISTINCT "participanteId") AS "participantesDistintos",
        COUNT(DISTINCT "estudoId") AS "estudosDistintos",
        AVG("leadTimeDias") AS "leadTimeMedio"
      FROM registros_amostra
      WHERE ${where}
      GROUP BY DATE_TRUNC('month', "dataRegistro")
      ORDER BY mes ASC
    `);

    return rows.map((r) => {
      const registros = Number(r.registros);
      const awbs = Number(r.awbs);
      return {
        mes: r.mes,
        registros,
        awbs,
        participantesDistintos: Number(r.participantesDistintos),
        estudosDistintos: Number(r.estudosDistintos),
        leadTimeMedioDias: this.leadTimeToNumber(r.leadTimeMedio),
        mediaAwbPorRegistro: registros > 0 ? Number((awbs / registros).toFixed(2)) : 0,
      };
    });
  }

  async porEstudo(query: QueryIndicadoresDto) {
    const where = this.buildWherePrisma(query);

    const [grupos, totalRegistros, pares] = await Promise.all([
      this.prisma.registroAmostra.groupBy({
        by: ['estudoId'],
        where,
        _count: { _all: true },
        _sum: { qtdAwb: true },
        _avg: { leadTimeDias: true },
      }),
      this.prisma.registroAmostra.count({ where }),
      this.prisma.registroAmostra.findMany({
        where,
        distinct: ['estudoId', 'participanteId'],
        select: { estudoId: true, participanteId: true },
      }),
    ]);

    const participantesPorEstudo = new Map<string, number>();
    for (const p of pares) {
      participantesPorEstudo.set(p.estudoId, (participantesPorEstudo.get(p.estudoId) ?? 0) + 1);
    }

    const estudos = await this.prisma.estudo.findMany({
      where: { id: { in: grupos.map((g) => g.estudoId) } },
    });
    const estudoPorId = new Map(estudos.map((e) => [e.id, e]));

    return grupos
      .map((g) => {
        const registros = g._count._all;
        return {
          estudoId: g.estudoId,
          nome: estudoPorId.get(g.estudoId)?.nome ?? '—',
          protocolo: estudoPorId.get(g.estudoId)?.protocolo ?? '—',
          registros,
          awbs: g._sum.qtdAwb ?? 0,
          participantes: participantesPorEstudo.get(g.estudoId) ?? 0,
          percentualVolume: totalRegistros > 0 ? Number(((registros / totalRegistros) * 100).toFixed(2)) : 0,
          leadTimeMedioDias: this.leadTimeToNumber(g._avg.leadTimeDias),
        };
      })
      .sort((a, b) => b.registros - a.registros);
  }

  async porCourier(query: QueryIndicadoresDto) {
    const where: Prisma.RegistroAmostraWhereInput = {
      ...this.buildWherePrisma(query),
      courierId: { not: null },
    };

    const [grupos, totalRegistros, pares] = await Promise.all([
      this.prisma.registroAmostra.groupBy({
        by: ['courierId'],
        where,
        _count: { _all: true },
        _sum: { qtdAwb: true },
        _avg: { leadTimeDias: true },
      }),
      this.prisma.registroAmostra.count({ where }),
      this.prisma.registroAmostra.findMany({
        where,
        distinct: ['courierId', 'participanteId'],
        select: { courierId: true, participanteId: true },
      }),
    ]);

    const participantesPorCourier = new Map<string, number>();
    for (const p of pares) {
      if (!p.courierId) continue;
      participantesPorCourier.set(p.courierId, (participantesPorCourier.get(p.courierId) ?? 0) + 1);
    }

    const courierIds = grupos.map((g) => g.courierId).filter((id): id is string => id !== null);
    const couriers = await this.prisma.courier.findMany({ where: { id: { in: courierIds } } });
    const courierPorId = new Map(couriers.map((c) => [c.id, c]));

    return grupos
      .filter((g) => g.courierId !== null)
      .map((g) => {
        const courierId = g.courierId as string;
        const registros = g._count._all;
        return {
          courierId,
          nome: courierPorId.get(courierId)?.nome ?? '—',
          registros,
          awbs: g._sum.qtdAwb ?? 0,
          participantes: participantesPorCourier.get(courierId) ?? 0,
          percentualVolume: totalRegistros > 0 ? Number(((registros / totalRegistros) * 100).toFixed(2)) : 0,
          leadTimeMedioDias: this.leadTimeToNumber(g._avg.leadTimeDias),
        };
      })
      .sort((a, b) => b.registros - a.registros);
  }
}
