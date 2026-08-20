import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { RolesGuard } from './roles.guard';

/**
 * Não há fluxo de login/JWT próprio aqui: a autenticação é feita pelo Supabase Auth
 * (login e troca de senha acontecem no frontend via supabase-js). Este módulo só
 * registra os guards globais que validam o token do Supabase em toda requisição
 * e aplicam controle de acesso por role.
 */
@Module({
  providers: [
    { provide: APP_GUARD, useClass: SupabaseAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}
