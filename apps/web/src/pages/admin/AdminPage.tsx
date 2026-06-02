import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { LogOut, RefreshCw, Users, Calendar, Check } from 'lucide-react';
import axios from 'axios';

// ── Types ─────────────────────────────────────────────────────

type Plan = 'trial' | 'starter' | 'family' | 'lifetime';

interface TenantRow {
  id: string;
  name: string;
  slug: string;
  plan: Plan;
  maxMembers: number;
  activeMembers: number;
  trialExpiresAt: string | null;
  planExpiresAt: string | null;
  isTrialExpired: boolean;
  createdAt: string;
}

// ── API client (uses X-Admin-Key, not JWT) ────────────────────

function makeAdminApi(key: string) {
  return axios.create({
    baseURL: '/api/v1/admin',
    headers: { 'X-Admin-Key': key, 'Content-Type': 'application/json' },
  });
}

// ── Constants ─────────────────────────────────────────────────

const PLAN_META: Record<Plan, { label: string; color: string; members: number; price: string }> = {
  trial:    { label: 'Trial',     color: 'bg-amber-100 text-amber-800',   members: 1,  price: 'Grátis' },
  starter:  { label: 'Starter',   color: 'bg-blue-100 text-blue-800',     members: 1,  price: 'R$ 19/mês' },
  family:   { label: 'Family',    color: 'bg-green-100 text-green-800',   members: 4,  price: 'R$ 29/mês' },
  lifetime: { label: 'Vitalício', color: 'bg-purple-100 text-purple-800', members: 10, price: 'R$ 197' },
};

// ── Main page ─────────────────────────────────────────────────

export function AdminPage() {
  const [apiKey, setApiKey] = useState<string>(() =>
    sessionStorage.getItem('admin_key') ?? '',
  );
  const [keyInput, setKeyInput] = useState('');
  const [editing, setEditing] = useState<TenantRow | null>(null);

  function handleLogin() {
    if (!keyInput.trim()) return;
    sessionStorage.setItem('admin_key', keyInput.trim());
    setApiKey(keyInput.trim());
  }

  function handleLogout() {
    sessionStorage.removeItem('admin_key');
    setApiKey('');
  }

  if (!apiKey) {
    return <KeyLoginScreen keyInput={keyInput} setKeyInput={setKeyInput} onLogin={handleLogin} />;
  }

  return (
    <TenantsScreen
      apiKey={apiKey}
      onLogout={handleLogout}
      editing={editing}
      setEditing={setEditing}
    />
  );
}

// ── Key login screen ──────────────────────────────────────────

function KeyLoginScreen({
  keyInput, setKeyInput, onLogin,
}: {
  keyInput: string;
  setKeyInput: (v: string) => void;
  onLogin: () => void;
}) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-gray-900 rounded-xl flex items-center justify-center mx-auto mb-4">
            <span className="text-white text-xl font-bold">A</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900">Admin FinFam</h1>
          <p className="text-sm text-gray-500 mt-1">Gerenciamento de licenças</p>
        </div>
        <div className="card p-6 space-y-4">
          <div>
            <label className="label">Admin API Key</label>
            <input
              type="password"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && onLogin()}
              className="input font-mono"
              placeholder="••••••••••••••••"
              autoFocus
            />
          </div>
          <button
            onClick={onLogin}
            disabled={!keyInput.trim()}
            className="btn-primary w-full"
          >
            Entrar
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Tenants screen ────────────────────────────────────────────

function TenantsScreen({
  apiKey, onLogout, editing, setEditing,
}: {
  apiKey: string;
  onLogout: () => void;
  editing: TenantRow | null;
  setEditing: (t: TenantRow | null) => void;
}) {
  const qc = useQueryClient();
  const adminApi = makeAdminApi(apiKey);

  const { data: tenants = [], isLoading, isError, refetch } = useQuery<TenantRow[]>({
    queryKey: ['admin', 'tenants', apiKey],
    queryFn: () => adminApi.get<TenantRow[]>('/tenants').then((r) => r.data),
    retry: false,
  });

  useEffect(() => {
    if (isError) onLogout();
  }, [isError, onLogout]);

  if (isError) return null;

  const stats = {
    total:    tenants.length,
    trial:    tenants.filter((t) => t.plan === 'trial').length,
    paid:     tenants.filter((t) => t.plan !== 'trial').length,
    expired:  tenants.filter((t) => t.isTrialExpired).length,
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 bg-gray-900 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">A</span>
          </div>
          <div>
            <h1 className="font-semibold text-gray-900">Admin FinFam</h1>
            <p className="text-xs text-gray-500">Gerenciamento de licenças</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => refetch()}
            className="btn-secondary text-sm flex items-center gap-1.5"
          >
            <RefreshCw size={14} />
            Atualizar
          </button>
          <button
            onClick={onLogout}
            className="btn-secondary text-sm flex items-center gap-1.5 text-red-600 border-red-200 hover:bg-red-50"
          >
            <LogOut size={14} />
            Sair
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total de tenants', value: stats.total, color: 'text-gray-900' },
            { label: 'Em trial',         value: stats.trial,   color: 'text-amber-600' },
            { label: 'Pagantes',         value: stats.paid,    color: 'text-green-600' },
            { label: 'Trial expirado',   value: stats.expired, color: 'text-red-600'   },
          ].map(({ label, value, color }) => (
            <div key={label} className="card p-4">
              <p className="text-xs text-gray-500">{label}</p>
              <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Tenant</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Plano</th>
                <th className="text-center px-4 py-3 font-medium text-gray-600">Membros</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Vencimento</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Cadastro</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">Carregando...</td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                    Nenhum tenant encontrado
                  </td>
                </tr>
              ) : tenants.map((t) => (
                <tr key={t.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{t.name}</p>
                    <p className="text-xs text-gray-400">{t.slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${PLAN_META[t.plan].color}`}>
                      {PLAN_META[t.plan].label}
                    </span>
                    {t.isTrialExpired && (
                      <span className="ml-1.5 text-xs font-medium px-2 py-1 rounded-full bg-red-100 text-red-700">
                        Expirado
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    <span className="flex items-center justify-center gap-1">
                      <Users size={13} />
                      {t.activeMembers}/{t.maxMembers}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {t.plan === 'trial' && t.trialExpiresAt
                      ? new Date(t.trialExpiresAt).toLocaleDateString('pt-BR')
                      : t.planExpiresAt
                      ? new Date(t.planExpiresAt).toLocaleDateString('pt-BR')
                      : t.plan === 'lifetime'
                      ? '—'
                      : <span className="text-gray-400 text-xs">sem data</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">
                    {new Date(t.createdAt).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => setEditing(t)}
                      className="btn-secondary text-xs px-3 py-1"
                    >
                      Alterar Plano
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      {editing && (
        <PlanModal
          tenant={editing}
          apiKey={apiKey}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            qc.invalidateQueries({ queryKey: ['admin', 'tenants'] });
          }}
        />
      )}
    </div>
  );
}

// ── Plan modal ────────────────────────────────────────────────

function PlanModal({
  tenant, apiKey, onClose, onSaved,
}: {
  tenant: TenantRow;
  apiKey: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const adminApi = makeAdminApi(apiKey);

  const [plan, setPlan]               = useState<Plan>(tenant.plan);
  const [planExpiresAt, setExpiry]    = useState('');

  const update = useMutation({
    mutationFn: () =>
      adminApi.patch(`/tenants/${tenant.id}/plan`, {
        plan,
        planExpiresAt: planExpiresAt || undefined,
      }).then((r) => r.data),
    onSuccess: () => {
      toast.success(`Plano de "${tenant.name}" atualizado para ${PLAN_META[plan].label}`);
      onSaved();
    },
    onError: () => toast.error('Erro ao atualizar plano'),
  });

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">Alterar Plano</h2>
        <p className="text-sm text-gray-500 mb-5">{tenant.name} · {tenant.slug}</p>

        {/* Plan selector */}
        <div className="space-y-2 mb-4">
          <label className="label">Novo Plano</label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PLAN_META) as Plan[]).map((p) => (
              <button
                key={p}
                onClick={() => setPlan(p)}
                className={`border rounded-lg p-3 text-left transition-colors ${
                  plan === p
                    ? 'border-brand-600 bg-brand-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-medium px-1.5 py-0.5 rounded-full ${PLAN_META[p].color}`}>
                    {PLAN_META[p].label}
                  </span>
                  {plan === p && <Check size={14} className="text-brand-600" />}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  até {PLAN_META[p].members} {PLAN_META[p].members === 1 ? 'membro' : 'membros'}
                </p>
                <p className="text-sm font-semibold text-gray-900">{PLAN_META[p].price}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Expiry date (optional, irrelevant for lifetime) */}
        {plan !== 'lifetime' && (
          <div className="mb-4">
            <label className="label flex items-center gap-1.5">
              <Calendar size={13} />
              Data de vencimento (opcional)
            </label>
            <input
              type="date"
              value={planExpiresAt}
              onChange={(e) => setExpiry(e.target.value)}
              className="input"
              min={new Date().toISOString().split('T')[0]}
            />
            <p className="text-xs text-gray-400 mt-1">
              Deixe em branco para não definir vencimento.
            </p>
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={() => update.mutate()}
            disabled={update.isPending}
            className="btn-primary flex-1"
          >
            {update.isPending ? 'Salvando...' : 'Confirmar'}
          </button>
        </div>
      </div>
    </div>
  );
}
