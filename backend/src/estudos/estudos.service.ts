import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paginate, paginationSkip } from '../common/pagination.util';
import { CreateEstudoDto } from './dto/create-estudo.dto';
import { UpdateEstudoDto } from './dto/update-estudo.dto';
import { QueryEstudoDto } from './dto/query-estudo.dto';

@Injectable()
export class EstudosService {
  constructor(private readonly prisma: PrismaService) {}

  create(dto: CreateEstudoDto) {
    return this.prisma.estudo.create({ data: dto });
  }

  async findAll(query: QueryEstudoDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.EstudoWhereInput = {
      status: query.status,
      ...(query.search && {
        OR: [
          { nome: { contains: query.search, mode: 'insensitive' } },
          { protocolo: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.estudo.findMany({
        where,
        skip: paginationSkip(page, limit),
        take: limit,
        orderBy: {
          [query.sortBy ?? 'criadoEm']: query.sortOrder ?? 'desc',
        } as Prisma.EstudoOrderByWithRelationInput,
      }),
      this.prisma.estudo.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const estudo = await this.prisma.estudo.findUnique({ where: { id } });
    if (!estudo) throw new NotFoundException('Estudo não encontrado');
    return estudo;
  }

  async update(id: string, dto: UpdateEstudoDto) {
    await this.findOne(id);
    return this.prisma.estudo.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.estudo.delete({ where: { id } });
  }
}
