"use client";
import { useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';
import { createClient as createBrowserClient } from '@/utils/supabase/client';
import { useRouter } from 'next/navigation';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';
import { useToast } from '@/lib/toast-context';

const supabase = createBrowserClient();

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { showToast } = useToast();

  const handleLogin = async (e: any) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return showToast(error.message, 'error');
    router.push('/dashboard');
  };

  return (
    <div className="relative flex min-h-full flex-col justify-center px-6 py-12 lg:px-8">
      <div className="absolute right-4 top-4">
        <ThemeToggleButton />
      </div>

      <div className="sm:mx-auto sm:w-full sm:max-w-sm">
        <h2 className="text-center text-2xl leading-9 font-bold tracking-tight text-gray-900 dark:text-white">
          Rastreamento de Amostras
        </h2>
        <p className="mt-2 text-center text-sm text-gray-500 dark:text-gray-400">Entre com seu e-mail e senha</p>
      </div>

      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-sm">
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="field-label">Email address</label>
            <input
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              name="email"
              required
              autoComplete="email"
              className="field-input"
            />
          </div>

          <div>
            <label htmlFor="password" className="field-label">Password</label>
            <div className="relative">
              <input
                id="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                type={mostrarSenha ? 'text' : 'password'}
                name="password"
                required
                autoComplete="current-password"
                className="field-input pr-10"
              />
              <button
                type="button"
                onClick={() => setMostrarSenha((v) => !v)}
                aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300"
              >
                {mostrarSenha ? <FiEyeOff size={18} /> : <FiEye size={18} />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary flex w-full justify-center">
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
