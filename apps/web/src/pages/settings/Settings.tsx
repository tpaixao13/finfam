import { useAuthStore } from '@/stores/auth.store';

const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  trial:    { label: 'Trial (90 dias)',   color: 'bg-amber-100 text-amber-800' },
  starter:  { label: 'Starter',           color: 'bg-blue-100 text-blue-800' },
  family:   { label: 'Family (4 membros)', color: 'bg-brand-100 text-brand-800' },
  lifetime: { label: 'Vitalício',         color: 'bg-purple-100 text-purple-800' },
};

export function SettingsPage() {
  const { user, tenant } = useAuthStore();
  const plan = PLAN_LABELS[tenant?.plan ?? 'trial'];

  return (
    <div className="max-w-2xl space-y-6">
      {/* Perfil */}
      <div className="card p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Meu Perfil</h2>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-brand-100 flex items-center justify-center">
            <span className="text-brand-700 text-xl font-bold">
              {user?.name.charAt(0).toUpperCase()}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900">{user?.name}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            {user?.isOwner && (
              <span className="text-xs bg-brand-50 text-brand-700 rounded-full px-2 py-0.5 mt-1 inline-block">
                Administrador
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Plano */}
      <div className="card p-6">
        <h2 className="font-semibold text-gray-900 mb-4">Plano Atual</h2>
        <div className="flex items-center justify-between">
          <div>
            <span className={`text-sm font-medium px-3 py-1 rounded-full ${plan.color}`}>
              {plan.label}
            </span>
            {tenant?.trialExpiresAt && (
              <p className="text-xs text-gray-500 mt-2">
                Expira em: {new Date(tenant.trialExpiresAt).toLocaleDateString('pt-BR')}
              </p>
            )}
          </div>
          {tenant?.plan === 'trial' && (
            <button className="btn-primary">
              Fazer Upgrade
            </button>
          )}
        </div>

        {/* Tabela de planos */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          {[
            { plan: 'Starter', price: 'R$ 19/mês', members: '1 membro' },
            { plan: 'Family',  price: 'R$ 29/mês', members: '4 membros' },
            { plan: 'Vitalício', price: 'R$ 197',  members: '10 membros' },
          ].map((p) => (
            <div key={p.plan} className="border border-gray-200 rounded-lg p-4 text-center">
              <p className="font-semibold text-gray-900">{p.plan}</p>
              <p className="text-brand-600 font-bold mt-1">{p.price}</p>
              <p className="text-xs text-gray-500 mt-1">{p.members}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
