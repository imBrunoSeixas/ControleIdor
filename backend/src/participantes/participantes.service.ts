import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paginate, paginationSkip } from '../common/pagination.util';
import { CreateParticipanteDto } from './dto/create-participante.dto';
import { UpdateParticipanteDto } from './dto/update-participante.dto';
import { QueryParticipanteDto } from './dto/query-participante.dto';

@Injectable()
export class ParticipantesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateParticipanteDto) {
    const estudo = await this.prisma.estudo.findUnique({ where: { id: dto.estudoId } });
    if (!estudo) throw new NotFoundException('Estudo não encontrado');

    const existing = await this.prisma.participante.findUnique({
      where: { estudoId_codigoParticipante: { estudoId: dto.estudoId, codigoParticipante: dto.codigoParticipante } },
    });
    if (existing) throw new ConflictException('Já existe um participante com esse código neste estudo');

    return this.prisma.participante.create({ data: dto });
  }

  async findAll(query: QueryParticipanteDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.ParticipanteWhereInput = {
      estudoId: query.estudoId,
      ...(query.search && { codigoParticipante: { contains: query.search, mode: 'insensitive' } }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.participante.findMany({
        where,
        include: { estudo: true },
        skip: paginationSkip(page, limit),
        take: limit,
        orderBy: {
          [query.sortBy ?? 'criadoEm']: query.sortOrder ?? 'desc',
        } as Prisma.ParticipanteOrderByWithRelationInput,
      }),
      this.prisma.participante.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const participante = await this.prisma.participante.findUnique({ where: { id }, include: { estudo: true } });
    if (!participante) throw new NotFoundException('Participante não encontrado');
    return participante;
  }

  async update(id: string, dto: UpdateParticipanteDto) {
    await this.findOne(id);
    return this.prisma.participante.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.participante.delete({ where: { id } });
  }
}
