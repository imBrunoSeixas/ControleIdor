import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { paginate, paginationSkip } from '../common/pagination.util';
import { CreateCourierDto } from './dto/create-courier.dto';
import { UpdateCourierDto } from './dto/update-courier.dto';
import { QueryCourierDto } from './dto/query-courier.dto';

@Injectable()
export class CouriersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateCourierDto) {
    const existing = await this.prisma.courier.findUnique({ where: { nome: dto.nome } });
    if (existing) throw new ConflictException('Já existe um courier com esse nome');
    return this.prisma.courier.create({ data: dto });
  }

  async findAll(query: QueryCourierDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.CourierWhereInput = {
      ativo: query.ativo,
      ...(query.search && { nome: { contains: query.search, mode: 'insensitive' } }),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.courier.findMany({
        where,
        skip: paginationSkip(page, limit),
        take: limit,
        orderBy: {
          [query.sortBy ?? 'nome']: query.sortOrder ?? 'asc',
        } as Prisma.CourierOrderByWithRelationInput,
      }),
      this.prisma.courier.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const courier = await this.prisma.courier.findUnique({ where: { id } });
    if (!courier) throw new NotFoundException('Courier não encontrado');
    return courier;
  }

  async update(id: string, dto: UpdateCourierDto) {
    await this.findOne(id);
    if (dto.nome) {
      const existing = await this.prisma.courier.findUnique({ where: { nome: dto.nome } });
      if (existing && existing.id !== id) throw new ConflictException('Já existe um courier com esse nome');
    }
    return this.prisma.courier.update({ where: { id }, data: dto });
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.prisma.courier.delete({ where: { id } });
  }
}
