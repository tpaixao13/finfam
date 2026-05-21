import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { formatMonth } from '@/lib/utils';

const TITLES: Record<string, string> = {
  '/':            'Dashboard',
  '/expenses':    'Despesas',
  '/salaries':    'Rendas',
  '/investments': 'Investimentos',
  '/settings':    'Configurações',
};

export function Header() {
  const { pathname } = useLocation();
  const { tenant } = useAuthStore();
  const now = new Date();

  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">
          {TITLES[pathname] ?? 'FinFam'}
        </h1>
        <p className="text-xs text-gray-500">
          {formatMonth(now.getFullYear(), now.getMonth() + 1)}
          {tenant && ` · ${tenant.name}`}
        </p>
      </div>

      {tenant?.plan === 'trial' && (
        <a
          href="/settings"
          className="text-xs bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-3 py-1 font-medium hover:bg-amber-100 transition-colors"
        >
          Trial — Fazer upgrade
        </a>
      )}
    </header>
  );
}
