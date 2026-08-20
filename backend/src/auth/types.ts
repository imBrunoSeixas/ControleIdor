import { Role } from '@prisma/client';

export interface AuthenticatedUser {
  id: string;
  email: string;
  nome: string;
  role: Role;
  ativo: boolean;
}
