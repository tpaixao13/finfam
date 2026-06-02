import { useState } from 'react';
import { Plus, X, Pencil } from 'lucide-react';
import { toast } from 'sonner';
import {
  useInvestments, useCreateInvestment, useUpdateInvestment, useDeleteInvestment,
  type Investment, type CreateInvestmentPayload,
} from '@/features/investments/api';
import { formatBRL } from '@/lib/utils';

const now = new Date();

const TYPE_LABELS: Record<string, string> = {
  fixed_income: 'Renda Fixa',
  crypto: 'Cripto',
  stocks: 'Ações',
  real_estate: 'Fundos Imobiliários',
};

export function InvestmentsPage() {
  const [editing, setEditing] = useState<Investment | null>(null);
  const [showForm, setShowForm] = useState(false);

  const { data: investments = [], isLoading } = useInvestments();
  const remove = useDeleteInvestment();

  const total = investments.reduce((s, i) => s + Number(i.amount), 0);

  function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este investimento?')) return;
    remove.mutate(id, {
      onSuccess: () => toast.success('Investimento excluído'),
      onError: () => toast.error('Erro ao excluir investimento'),
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm text-gray-500">
          Total investido:{' '}
          <strong className="text-gray-900 text-lg">{formatBRL(total)}</strong>
        </h2>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} />
          Novo Investimento
        </button>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Descrição</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Tipo</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Taxa/Moeda</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Valor</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : investments.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-2">Nenhum investimento cadastrado</p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="text-brand-600 text-sm font-medium hover:underline"
                  >
                    + Adicionar primeiro investimento
                  </button>
                </td>
              </tr>
            ) : investments.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{inv.description}</td>
                <td className="px-4 py-3 text-gray-600">{TYPE_LABELS[inv.investmentType] ?? inv.investmentType}</td>
                <td className="px-4 py-3 text-gray-600">
                  {inv.cryptoCoin
                    ? inv.cryptoCoin.toUpperCase()
                    : inv.annualRate
                    ? `${(Number(inv.annualRate) * 100).toFixed(2)}% a.a.`
                    : '—'}
                </td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">
                  {formatBRL(Number(inv.amount))}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2 justify-end">
                    <button
                      onClick={() => setEditing(inv)}
                      className="text-gray-400 hover:text-brand-600 transition-colors"
                      title="Editar"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      onClick={() => handleDelete(inv.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                      title="Excluir"
                    >
                      <X size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <InvestmentModal onClose={() => setShowForm(false)} />
      )}
      {editing && (
        <InvestmentModal investment={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

// ── Shared modal for create + edit ────────────────────────────

function InvestmentModal({
  investment,
  onClose,
}: {
  investment?: Investment;
  onClose: () => void;
}) {
  const isEdit = !!investment;

  const [form, setForm] = useState<CreateInvestmentPayload>({
    description: investment?.description ?? '',
    amount: investment ? Number(investment.amount) : ('' as unknown as number),
    investmentType: investment?.investmentType ?? 'fixed_income',
    annualRate: investment?.annualRate ? Number(investment.annualRate) : undefined,
    cryptoCoin: investment?.cryptoCoin ?? undefined,
    year: investment?.year ?? now.getFullYear(),
    month: investment?.month ?? (now.getMonth() + 1),
    notes: investment?.notes ?? undefined,
  });

  const create = useCreateInvestment();
  const update = useUpdateInvestment(investment?.id ?? '');
  const saving = create.isPending || update.isPending;

  function handleSave() {
    const payload = { ...form, amount: Number(form.amount) };
    if (isEdit) {
      update.mutate(payload, {
        onSuccess: () => { toast.success('Investimento atualizado'); onClose(); },
        onError: () => toast.error('Erro ao atualizar investimento'),
      });
    } else {
      create.mutate(payload, {
        onSuccess: () => { toast.success('Investimento cadastrado'); onClose(); },
        onError: () => toast.error('Erro ao cadastrar investimento'),
      });
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {isEdit ? 'Editar Investimento' : 'Novo Investimento'}
        </h2>
        <div className="space-y-3">
          <div>
            <label className="label">Descrição</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input"
              placeholder="Ex: Tesouro Direto IPCA+"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                value={form.amount === ('' as unknown as number) ? '' : form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value as unknown as number })}
                className="input"
                placeholder="0,00"
              />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select
                value={form.investmentType}
                onChange={(e) => setForm({ ...form, investmentType: e.target.value as CreateInvestmentPayload['investmentType'] })}
                className="input"
              >
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          {form.investmentType === 'fixed_income' && (
            <div>
              <label className="label">Taxa anual (decimal, ex: 0.1378 = 13,78%)</label>
              <input
                type="number"
                step="0.0001"
                value={form.annualRate ?? ''}
                onChange={(e) => setForm({ ...form, annualRate: e.target.value ? Number(e.target.value) : undefined })}
                className="input"
                placeholder="Ex: 0.1378"
              />
            </div>
          )}

          {form.investmentType === 'crypto' && (
            <div>
              <label className="label">Moeda (ticker)</label>
              <input
                value={form.cryptoCoin ?? ''}
                onChange={(e) => setForm({ ...form, cryptoCoin: e.target.value })}
                className="input"
                placeholder="Ex: BTC"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Mês</label>
              <select
                value={form.month}
                onChange={(e) => setForm({ ...form, month: Number(e.target.value) })}
                className="input"
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>
                    {new Date(2024, i, 1).toLocaleDateString('pt-BR', { month: 'long' })}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Ano</label>
              <select
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
                className="input"
              >
                {[2024, 2025, 2026, 2027].map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={saving || !form.description || !form.amount}
            className="btn-primary flex-1"
          >
            {saving ? 'Salvando...' : isEdit ? 'Atualizar' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
