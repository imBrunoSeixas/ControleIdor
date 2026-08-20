'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { FiBarChart2, FiClipboard, FiDroplet, FiLogOut, FiTruck, FiUsers } from 'react-icons/fi';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { ThemeToggleButton } from '@/components/ThemeToggleButton';

const NAV_ITEMS = [
  { href: '/dashboard', label: 'Dashboard', icon: FiBarChart2 },
  { href: '/estudos', label: 'Estudos', icon: FiClipboard },
  { href: '/couriers', label: 'Couriers', icon: FiTruck },
  { href: '/participantes', label: 'Participantes', icon: FiUsers },
  { href: '/registros-amostra', label: 'Registros de Amostra', icon: FiDroplet },
];

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { usuario, loading, signOut } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-full items-center justify-center text-gray-500 dark:text-gray-400">
        Carregando...
      </div>
    );
  }

  return (
    <div className="min-h-full">
      <header className="border-b border-gray-200 bg-white dark:border-white/10 dark:bg-gray-900">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
          <nav className="flex flex-wrap items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const active = pathname?.startsWith(item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-2 text-sm font-medium ${
                    active
                      ? 'bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-white'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-white'
                  }`}
                >
                  <Icon size={16} />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-300">
            {usuario && (
              <span>
                {usuario.nome} <span className="text-gray-400 dark:text-gray-500">({usuario.role})</span>
              </span>
            )}
            <ThemeToggleButton />
            <button onClick={signOut} className="btn-secondary flex items-center gap-1.5">
              <FiLogOut size={14} />
              Sair
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <Shell>{children}</Shell>
    </AuthProvider>
  );
}
