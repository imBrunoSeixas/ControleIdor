import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseService } from '../supabase/supabase.service';
import { paginate, paginationSkip } from '../common/pagination.util';
import { CreateUsuarioDto } from './dto/create-usuario.dto';
import { UpdateUsuarioDto } from './dto/update-usuario.dto';
import { QueryUsuarioDto } from './dto/query-usuario.dto';

@Injectable()
export class UsuariosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly supabaseService: SupabaseService,
  ) {}

  async create(dto: CreateUsuarioDto) {
    const existing = await this.prisma.usuario.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException('Já existe um usuário com esse e-mail');

    const authUser = await this.supabaseService.createAuthUser(dto.email, dto.senha);
    if (!authUser) throw new BadRequestException('Não foi possível criar o usuário no Supabase Auth');

    return this.prisma.usuario.create({
      data: {
        id: authUser.id,
        nome: dto.nome,
        email: dto.email,
        role: dto.role,
      },
    });
  }

  async findAll(query: QueryUsuarioDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;

    const where: Prisma.UsuarioWhereInput = query.search
      ? {
          OR: [
            { nome: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {};

    const [data, total] = await this.prisma.$transaction([
      this.prisma.usuario.findMany({
        where,
        skip: paginationSkip(page, limit),
        take: limit,
        orderBy: {
          [query.sortBy ?? 'nome']: query.sortOrder ?? 'asc',
        } as Prisma.UsuarioOrderByWithRelationInput,
      }),
      this.prisma.usuario.count({ where }),
    ]);

    return paginate(data, total, page, limit);
  }

  async findOne(id: string) {
    const usuario = await this.prisma.usuario.findUnique({ where: { id } });
    if (!usuario) throw new NotFoundException('Usuário não encontrado');
    return usuario;
  }

  async update(id: string, dto: UpdateUsuarioDto) {
    await this.findOne(id);
    return this.prisma.usuario.update({ where: { id }, data: dto });
  }

  async resetSenha(id: string, novaSenha: string) {
    await this.findOne(id);
    const ok = await this.supabaseService.updateAuthUserPassword(id, novaSenha);
    if (!ok) throw new BadRequestException('Não foi possível redefinir a senha no Supabase Auth');
  }
}
