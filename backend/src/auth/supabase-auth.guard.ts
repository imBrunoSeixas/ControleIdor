import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../prisma/prisma.service';
import { SupabaseService } from '../supabase/supabase.service';
import { IS_PUBLIC_KEY } from './public.decorator';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly prisma: PrismaService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const authorization: string | undefined = request.headers?.authorization;
    if (!authorization?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token de autenticação ausente');
    }

    const token = authorization.slice('Bearer '.length);
    const supabaseUser = await this.supabaseService.getUserFromToken(token);
    if (!supabaseUser) {
      throw new UnauthorizedException('Token inválido ou expirado');
    }

    const usuario = await this.prisma.usuario.findUnique({ where: { id: supabaseUser.id } });
    if (!usuario || !usuario.ativo) {
      throw new UnauthorizedException('Usuário não provisionado ou inativo');
    }

    request.user = {
      id: usuario.id,
      email: usuario.email,
      nome: usuario.nome,
      role: usuario.role,
      ativo: usuario.ativo,
    };
    return true;
  }
}
