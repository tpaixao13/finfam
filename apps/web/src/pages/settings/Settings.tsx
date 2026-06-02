import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { User, Shield, Users, Bell, Trash2, Plus, Send } from 'lucide-react';
import { useAuthStore } from '@/stores/auth.store';
import {
  useMembers, useUpdateProfile, useChangePassword,
  useAddMember, useRemoveMember,
} from '@/features/users/api';
import {
  useNotificationSettings, useUpsertNotificationSettings,
  useTestNotification, useDeleteNotificationSettings,
} from '@/features/notifications/api';

type Tab = 'profile' | 'security' | 'members' | 'notifications';

const PLAN_LABELS: Record<string, { label: string; color: string }> = {
  trial:    { label: 'Trial (90 dias)',    color: 'bg-amber-100 text-amber-800' },
  starter:  { label: 'Starter',            color: 'bg-blue-100 text-blue-800' },
  family:   { label: 'Family (4 membros)', color: 'bg-brand-100 text-brand-800' },
  lifetime: { label: 'Vitalício',          color: 'bg-purple-100 text-purple-800' },
};

export function SettingsPage() {
  const [tab, setTab] = useState<Tab>('profile');
  const { user, tenant } = useAuthStore();
  const plan = PLAN_LABELS[tenant?.plan ?? 'trial'];

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'profile',       label: 'Perfil',         icon: <User size={16} /> },
    { id: 'security',      label: 'Segurança',      icon: <Shield size={16} /> },
    { id: 'members',       label: 'Membros',        icon: <Users size={16} /> },
    { id: 'notifications', label: 'Notificações',   icon: <Bell size={16} /> },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      {/* Plan badge */}
      <div className="card p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className={`text-sm font-medium px-3 py-1 rounded-full ${plan.color}`}>
            {plan.label}
          </span>
          {tenant?.trialExpiresAt && (
            <span className="text-xs text-gray-500">
              Expira em {new Date(tenant.trialExpiresAt).toLocaleDateString('pt-BR')}
            </span>
          )}
        </div>
        {tenant?.plan === 'trial' && (
          <button className="btn-primary text-sm">Fazer Upgrade</button>
        )}
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 border-b border-gray-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.id
                ? 'border-brand-600 text-brand-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'profile'       && <ProfileSection user={user} />}
      {tab === 'security'      && <SecuritySection />}
      {tab === 'members'       && <MembersSection currentUserId={user?.id} isOwner={user?.isOwner} />}
      {tab === 'notifications' && <NotificationsSection />}
    </div>
  );
}

// ── Profile ───────────────────────────────────────────────────

function ProfileSection({ user }: { user: { id: string; name: string; email: string; isOwner: boolean } | null }) {
  const [name, setName] = useState(user?.name ?? '');
  const update = useUpdateProfile();
  const { setAuth, tenant, user: storeUser } = useAuthStore();

  function handleSave() {
    update.mutate({ name }, {
      onSuccess: (updated) => {
        if (storeUser && tenant) {
          setAuth(useAuthStore.getState().accessToken ?? '', { ...storeUser, name: updated.name }, tenant);
        }
        toast.success('Perfil atualizado');
      },
      onError: () => toast.error('Erro ao atualizar perfil'),
    });
  }

  return (
    <div className="card p-6 space-y-4">
      <h2 className="font-semibold text-gray-900">Meu Perfil</h2>

      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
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

      <div>
        <label className="label">Nome</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="input"
          placeholder="Seu nome"
        />
      </div>

      <div>
        <label className="label">Email</label>
        <input
          value={user?.email ?? ''}
          className="input bg-gray-50 text-gray-500 cursor-not-allowed"
          disabled
        />
      </div>

      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={update.isPending || !name.trim() || name === user?.name}
          className="btn-primary"
        >
          {update.isPending ? 'Salvando...' : 'Salvar Alterações'}
        </button>
      </div>
    </div>
  );
}

// ── Security ──────────────────────────────────────────────────

function SecuritySection() {
  const [form, setForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const changePassword = useChangePassword();

  function handleSave() {
    if (form.newPassword !== form.confirmPassword) {
      toast.error('As senhas não coincidem');
      return;
    }
    if (form.newPassword.length < 8) {
      toast.error('A nova senha deve ter no mínimo 8 caracteres');
      return;
    }
    changePassword.mutate(
      { currentPassword: form.currentPassword, newPassword: form.newPassword },
      {
        onSuccess: () => {
          toast.success('Senha alterada com sucesso');
          setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
        },
        onError: () => toast.error('Senha atual incorreta'),
      },
    );
  }

  return (
    <div className="card p-6 space-y-4">
      <h2 className="font-semibold text-gray-900">Trocar Senha</h2>
      <div>
        <label className="label">Senha Atual</label>
        <input
          type="password"
          value={form.currentPassword}
          onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
          className="input"
          autoComplete="current-password"
        />
      </div>
      <div>
        <label className="label">Nova Senha</label>
        <input
          type="password"
          value={form.newPassword}
          onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
          className="input"
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
        />
      </div>
      <div>
        <label className="label">Confirmar Nova Senha</label>
        <input
          type="password"
          value={form.confirmPassword}
          onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
          className="input"
          autoComplete="new-password"
        />
      </div>
      <div className="flex justify-end">
        <button
          onClick={handleSave}
          disabled={changePassword.isPending || !form.currentPassword || !form.newPassword}
          className="btn-primary"
        >
          {changePassword.isPending ? 'Salvando...' : 'Alterar Senha'}
        </button>
      </div>
    </div>
  );
}

// ── Members ───────────────────────────────────────────────────

function MembersSection({
  currentUserId,
  isOwner,
}: {
  currentUserId?: string;
  isOwner?: boolean;
}) {
  const { data: members = [], isLoading } = useMembers();
  const remove = useRemoveMember();
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ name: '', email: '', password: '' });
  const addMember = useAddMember();

  function handleRemove(id: string, name: string) {
    if (!confirm(`Remover ${name} da família?`)) return;
    remove.mutate(id, {
      onSuccess: () => toast.success('Membro removido'),
      onError: () => toast.error('Erro ao remover membro'),
    });
  }

  function handleAdd() {
    addMember.mutate(addForm, {
      onSuccess: () => {
        toast.success('Membro adicionado');
        setShowAdd(false);
        setAddForm({ name: '', email: '', password: '' });
      },
      onError: () => toast.error('Erro ao adicionar membro. Verifique o email e a senha.'),
    });
  }

  return (
    <div className="card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Membros da Família</h2>
        {isOwner && (
          <button onClick={() => setShowAdd(!showAdd)} className="btn-primary text-sm">
            <Plus size={15} />
            Adicionar
          </button>
        )}
      </div>

      {showAdd && (
        <div className="border border-gray-200 rounded-lg p-4 space-y-3 bg-gray-50">
          <p className="text-sm font-medium text-gray-700">Novo Membro</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Nome</label>
              <input
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                className="input"
                placeholder="Nome completo"
              />
            </div>
            <div>
              <label className="label">Email</label>
              <input
                type="email"
                value={addForm.email}
                onChange={(e) => setAddForm({ ...addForm, email: e.target.value })}
                className="input"
                placeholder="email@exemplo.com"
              />
            </div>
          </div>
          <div>
            <label className="label">Senha temporária</label>
            <input
              type="password"
              value={addForm.password}
              onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
              className="input"
              placeholder="Mínimo 8 caracteres"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowAdd(false)} className="btn-secondary text-sm">Cancelar</button>
            <button
              onClick={handleAdd}
              disabled={addMember.isPending || !addForm.name || !addForm.email || !addForm.password}
              className="btn-primary text-sm"
            >
              {addMember.isPending ? 'Adicionando...' : 'Adicionar'}
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-gray-400 text-sm text-center py-4">Carregando...</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center shrink-0">
                  <span className="text-brand-700 text-sm font-bold">
                    {m.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{m.name}</p>
                  <p className="text-xs text-gray-500">{m.email}</p>
                </div>
                {m.isOwner && (
                  <span className="text-xs bg-brand-50 text-brand-700 rounded-full px-2 py-0.5">
                    Admin
                  </span>
                )}
                {!m.isActive && (
                  <span className="text-xs bg-red-50 text-red-600 rounded-full px-2 py-0.5">
                    Inativo
                  </span>
                )}
              </div>
              {isOwner && m.id !== currentUserId && (
                <button
                  onClick={() => handleRemove(m.id, m.name)}
                  className="text-gray-400 hover:text-red-500 transition-colors"
                  title="Remover membro"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Notifications ─────────────────────────────────────────────

function NotificationsSection() {
  const { data: settings, isLoading } = useNotificationSettings();
  const upsert   = useUpsertNotificationSettings();
  const testSend = useTestNotification();
  const deleteSettings = useDeleteNotificationSettings();

  const [form, setForm] = useState({
    enabled: false,
    botToken: '',
    chatId: '',
    sendHour: 8,
    sendMinute: 0,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        enabled:     settings.enabled,
        botToken:    settings.botToken ?? '',
        chatId:      settings.chatId ?? '',
        sendHour:    settings.sendHour,
        sendMinute:  settings.sendMinute,
      });
    }
  }, [settings]);

  function handleSave() {
    upsert.mutate(
      { ...form, botToken: form.botToken || undefined, chatId: form.chatId || undefined },
      {
        onSuccess: () => toast.success('Configurações salvas'),
        onError: () => toast.error('Erro ao salvar configurações'),
      },
    );
  }

  function handleTest() {
    testSend.mutate(undefined, {
      onSuccess: () => toast.success('Mensagem de teste enviada!'),
      onError: () => toast.error('Falha ao enviar. Verifique o token e o chat ID.'),
    });
  }

  function handleDelete() {
    if (!confirm('Remover todas as configurações de notificação?')) return;
    deleteSettings.mutate(undefined, {
      onSuccess: () => {
        toast.success('Configurações removidas');
        setForm({ enabled: false, botToken: '', chatId: '', sendHour: 8, sendMinute: 0 });
      },
      onError: () => toast.error('Erro ao remover configurações'),
    });
  }

  if (isLoading) {
    return <div className="card p-6 text-center text-gray-400 text-sm">Carregando...</div>;
  }

  return (
    <div className="card p-6 space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold text-gray-900">Notificações via Telegram</h2>
        {settings && (
          <button
            onClick={handleDelete}
            className="text-gray-400 hover:text-red-500 transition-colors text-sm flex items-center gap-1"
          >
            <Trash2 size={14} />
            Remover
          </button>
        )}
      </div>

      <p className="text-sm text-gray-500">
        Receba um resumo diário das despesas pendentes direto no Telegram.{' '}
        <a
          href="https://t.me/BotFather"
          target="_blank"
          rel="noopener noreferrer"
          className="text-brand-600 hover:underline"
        >
          Como criar um bot?
        </a>
      </p>

      <label className="flex items-center gap-3 cursor-pointer">
        <div className="relative">
          <input
            type="checkbox"
            className="sr-only"
            checked={form.enabled}
            onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
          />
          <div className={`w-10 h-6 rounded-full transition-colors ${form.enabled ? 'bg-brand-600' : 'bg-gray-300'}`} />
          <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${form.enabled ? 'translate-x-5' : 'translate-x-1'}`} />
        </div>
        <span className="text-sm font-medium text-gray-700">
          {form.enabled ? 'Notificações ativas' : 'Notificações desativadas'}
        </span>
      </label>

      <div>
        <label className="label">Bot Token</label>
        <input
          value={form.botToken}
          onChange={(e) => setForm({ ...form, botToken: e.target.value })}
          className="input font-mono text-sm"
          placeholder="123456:ABC-DEF1234ghIkl-zyx57W2v1u123ew11"
        />
      </div>

      <div>
        <label className="label">Chat ID</label>
        <input
          value={form.chatId}
          onChange={(e) => setForm({ ...form, chatId: e.target.value })}
          className="input"
          placeholder="-100123456789"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Hora de envio</label>
          <select
            value={form.sendHour}
            onChange={(e) => setForm({ ...form, sendHour: Number(e.target.value) })}
            className="input"
          >
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>{String(i).padStart(2, '0')}h</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Minuto</label>
          <select
            value={form.sendMinute}
            onChange={(e) => setForm({ ...form, sendMinute: Number(e.target.value) })}
            className="input"
          >
            {[0, 15, 30, 45].map((m) => (
              <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
            ))}
          </select>
        </div>
      </div>

      {settings?.lastSentAt && (
        <p className="text-xs text-gray-400">
          Último envio: {new Date(settings.lastSentAt).toLocaleString('pt-BR')}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <button
          onClick={handleTest}
          disabled={testSend.isPending || !form.botToken || !form.chatId}
          className="btn-secondary flex items-center gap-2"
        >
          <Send size={15} />
          {testSend.isPending ? 'Enviando...' : 'Testar Agora'}
        </button>
        <button
          onClick={handleSave}
          disabled={upsert.isPending}
          className="btn-primary flex-1"
        >
          {upsert.isPending ? 'Salvando...' : 'Salvar Configurações'}
        </button>
      </div>
    </div>
  );
}
