import { createClient as createBrowserClient } from '@/utils/supabase/client';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  status: number;
  details?: string[];

  constructor(status: number, message: string, details?: string[]) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

async function authHeader(): Promise<Record<string, string>> {
  const supabase = createBrowserClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = await authHeader();
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...headers,
      ...init?.headers,
    },
  });

  if (res.status === 204) return undefined as T;

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      const supabase = createBrowserClient();
      await supabase.auth.signOut();
      window.location.href = '/login';
      // navegação em andamento: não deixa o chamador tentar renderizar com dado ausente
      return new Promise<T>(() => {});
    }
    throw new ApiError(res.status, body?.message ?? 'Erro na requisição', body?.details);
  }
  return body as T;
}

function toQueryString(params?: Record<string, string | number | boolean | undefined>): string {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
}

/** Baixa um endpoint que retorna arquivo (CSV, etc.) e dispara o download no navegador. */
async function download(path: string, params: Record<string, string | number | boolean | undefined> | undefined, filename: string) {
  const headers = await authHeader();
  const res = await fetch(`${API_URL}${path}${toQueryString(params)}`, { headers });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(res.status, body?.message ?? 'Erro ao baixar arquivo');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

/** Envia um arquivo via multipart/form-data (upload de planilha). */
async function upload<T>(path: string, file: File, fieldName = 'arquivo'): Promise<T> {
  const headers = await authHeader();
  const formData = new FormData();
  formData.append(fieldName, file);
  const res = await fetch(`${API_URL}${path}`, { method: 'POST', headers, body: formData });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.message ?? 'Erro ao enviar arquivo', body?.details);
  }
  return body as T;
}

export const api = {
  get: <T>(path: string, params?: Record<string, string | number | boolean | undefined>) =>
    request<T>(`${path}${toQueryString(params)}`),
  post: <T>(path: string, data: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(data) }),
  patch: <T>(path: string, data: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(data) }),
  delete: (path: string) => request<void>(path, { method: 'DELETE' }),
  download,
  upload,
};
