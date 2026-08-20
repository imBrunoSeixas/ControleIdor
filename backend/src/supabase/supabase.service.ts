import { Injectable, Logger } from '@nestjs/common';
import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

@Injectable()
export class SupabaseService {
  private readonly logger = new Logger(SupabaseService.name);
  private readonly client: SupabaseClient | null;

  constructor() {
    const url = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_KEY;
    if (!url || !serviceKey) {
      this.logger.warn('SUPABASE_URL ou SUPABASE_SERVICE_KEY não configurados');
      this.client = null;
      return;
    }
    this.client = createClient(url, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  /** Valida um access token emitido pelo Supabase Auth e retorna o usuário correspondente. */
  async getUserFromToken(token: string): Promise<User | null> {
    if (!this.client) return null;
    const { data, error } = await this.client.auth.getUser(token);
    if (error || !data?.user) return null;
    return data.user;
  }

  /** Busca um usuário do Supabase Auth pelo e-mail (usado no seed). */
  async getUserByEmail(email: string): Promise<User | null> {
    if (!this.client) return null;
    let page = 1;
    const perPage = 200;
    while (true) {
      const { data, error } = await this.client.auth.admin.listUsers({ page, perPage });
      if (error || !data) return null;
      const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
      if (found) return found;
      if (data.users.length < perPage) return null;
      page += 1;
    }
  }

  /** Cria um usuário no Supabase Auth (usado pelo ADMIN ao provisionar um novo usuário). */
  async createAuthUser(email: string, password: string): Promise<User | null> {
    if (!this.client) return null;
    const { data, error } = await this.client.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    if (error || !data?.user) return null;
    return data.user;
  }

  /** Redefine a senha de outro usuário no Supabase Auth (ação administrativa). */
  async updateAuthUserPassword(userId: string, password: string): Promise<boolean> {
    if (!this.client) return false;
    const { error } = await this.client.auth.admin.updateUserById(userId, { password });
    return !error;
  }
}
