import { SetMetadata } from '@nestjs/common';
import { Role } from '@prisma/client';

export const ROLES_KEY = 'roles';

/** Restringe a rota aos perfis informados. Requer SupabaseAuthGuard + RolesGuard globais. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
