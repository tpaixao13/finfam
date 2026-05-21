import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, X, Upload } from 'lucide-react';
import { apiGet, apiPost, apiPatch, apiDelete } from '@/lib/api';
import { formatBRL, CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ImportModal } from './ImportModal';

interface Expense {
  id: string;
  description: string;
  amount: number;
  category: string;
  paymentMethod: string;
  year: number;
  month: number;
  day: number;
  paid: boolean;
}

const now = new Date();

export function ExpensesPage() {
  const qc = useQueryClient();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [showForm, setShowForm]     = useState(false);
  const [showImport, setShowImport] = useState(false);

  const { data, isLoading } = useQuery<{ items: Expense[]; total: number }>({
    queryKey: ['expenses', year, month],
    queryFn: () => apiGet(`/expenses?year=${year}&month=${month}&limit=100`),
  });

  const togglePaid = useMutation({
    mutationFn: (id: string) => apiPatch(`/expenses/${id}/toggle-paid`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiDelete(`/expenses/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['expenses'] }),
  });

  const expenses = data?.items ?? [];
  const total = expenses.reduce((s, e) => s + e.amount, 0);

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="input w-auto"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i, 1).toLocaleDateString('pt-BR', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="input w-auto"
          >
            {[2024, 2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            Total: <strong className="text-gray-900">{formatBRL(total)}</strong>
          </span>
          <button
            onClick={() => setShowImport(true)}
            className="btn-secondary"
          >
            <Upload size={16} />
            Importar Extrato
          </button>
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary"
          >
            <Plus size={16} />
            Nova Despesa
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Descrição</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Categoria</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Forma</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Data</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Valor</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Pago</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  Carregando...
                </td>
              </tr>
            ) : expenses.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-gray-400">
                  Nenhuma despesa em {month}/{year}
                </td>
              </tr>
            ) : (
              expenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium text-gray-900">{expense.description}</td>
                  <td className="px-4 py-3 text-gray-600">
                    {CATEGORY_LABELS[expense.category] ?? expense.category}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {PAYMENT_METHOD_LABELS[expense.paymentMethod] ?? expense.paymentMethod}
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    {String(expense.day).padStart(2, '0')}/{String(expense.month).padStart(2, '0')}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {formatBRL(expense.amount)}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => togglePaid.mutate(expense.id)}
                      className={cn(
                        'w-6 h-6 rounded-full border-2 flex items-center justify-center mx-auto transition-colors',
                        expense.paid
                          ? 'bg-brand-600 border-brand-600 text-white'
                          : 'border-gray-300 hover:border-brand-400',
                      )}
                    >
                      {expense.paid && <Check size={12} />}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => remove.mutate(expense.id)}
                      className="text-gray-400 hover:text-red-500 transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showImport && (
        <ImportModal onClose={() => setShowImport(false)} />
      )}

      {showForm && (
        <AddExpenseModal
          onClose={() => setShowForm(false)}
          onSaved={() => {
            setShowForm(false);
            qc.invalidateQueries({ queryKey: ['expenses'] });
          }}
          year={year}
          month={month}
        />
      )}
    </div>
  );
}

function AddExpenseModal({
  onClose, onSaved, year, month,
}: {
  onClose: () => void;
  onSaved: () => void;
  year: number;
  month: number;
}) {
  const [form, setForm] = useState({
    description: '',
    amount: '',
    category: 'other',
    paymentMethod: 'pix',
    day: String(new Date().getDate()),
    paid: false,
  });
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await apiPost('/expenses', {
        ...form,
        amount: parseFloat(form.amount),
        day: parseInt(form.day),
        year,
        month,
      });
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Nova Despesa</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Descrição</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="input"
              placeholder="Ex: Supermercado"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Valor (R$)</label>
              <input
                type="number"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                className="input"
                placeholder="0,00"
              />
            </div>
            <div>
              <label className="label">Dia</label>
              <input
                type="number"
                min={1} max={31}
                value={form.day}
                onChange={(e) => setForm({ ...form, day: e.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Categoria</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input"
              >
                {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Forma de Pagamento</label>
              <select
                value={form.paymentMethod}
                onChange={(e) => setForm({ ...form, paymentMethod: e.target.value })}
                className="input"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.paid}
              onChange={(e) => setForm({ ...form, paid: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-brand-600"
            />
            <span className="text-sm text-gray-700">Já pago</span>
          </label>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={saving || !form.description || !form.amount}
            className="btn-primary flex-1"
          >
            {saving ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
