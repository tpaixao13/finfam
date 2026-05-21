import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { apiPost } from '@/lib/api';

export function TrialExpiredPage() {
  const { clear } = useAuthStore();

  async function handleLogout() {
    try { await apiPost('/auth/logout'); } catch { /* ignora */ }
    clear();
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-6">
          <span className="text-3xl">⏰</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Trial expirado</h1>
        <p className="text-gray-500 mb-8">
          Seu período gratuito de 90 dias chegou ao fim. Escolha um plano para continuar.
        </p>
        <div className="space-y-3">
          <Link to="/settings" className="btn-primary w-full block">
            Ver planos
          </Link>
          <button onClick={handleLogout} className="btn-secondary w-full">
            Sair
          </button>
        </div>
      </div>
    </div>
  );
}
