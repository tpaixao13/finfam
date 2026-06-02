import { useState } from 'react';
import { Plus, Check, X } from 'lucide-react';
import { toast } from 'sonner';
import {
  useSalaries, useCreateSalary, useToggleReceived, useDeleteSalary,
  type CreateSalaryPayload,
} from '@/features/salaries/api';
import { formatBRL } from '@/lib/utils';

const now = new Date();

export function SalariesPage() {
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [showForm, setShowForm] = useState(false);

  const { data: salaries = [], isLoading } = useSalaries(year, month);
  const toggle = useToggleReceived();
  const remove = useDeleteSalary();

  const total = salaries.reduce((s, r) => s + Number(r.amount), 0);

  function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir esta renda?')) return;
    remove.mutate(id, {
      onSuccess: () => toast.success('Renda excluída'),
      onError: () => toast.error('Erro ao excluir renda'),
    });
  }

  function handleToggle(id: string) {
    toggle.mutate(id, {
      onError: () => toast.error('Erro ao atualizar status'),
    });
  }

  return (
    <div className="space-y-4">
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
            {[2024, 2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">
            Total: <strong className="text-gray-900">{formatBRL(total)}</strong>
          </span>
          <button onClick={() => setShowForm(true)} className="btn-primary">
            <Plus size={16} />
            Nova Renda
          </button>
        </div>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Tipo</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Valor</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Recebido</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : salaries.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-2">Nenhuma renda em {month}/{year}</p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="text-brand-600 text-sm font-medium hover:underline"
                  >
                    + Adicionar primeira renda
                  </button>
                </td>
              </tr>
            ) : salaries.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{s.company ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">
                  {s.incomeType === 'fixed' ? 'Fixa' : 'Variável'}
                </td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">
                  {formatBRL(Number(s.amount))}
                </td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => handleToggle(s.id)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mx-auto transition-colors ${
                      s.received
                        ? 'bg-brand-600 border-brand-600 text-white'
                        : 'border-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {s.received && <Check size={12} />}
                  </button>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    onClick={() => handleDelete(s.id)}
                    className="text-gray-400 hover:text-red-500 transition-colors"
                    title="Excluir"
                  >
                    <X size={16} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && (
        <AddSalaryModal
          year={year}
          month={month}
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  );
}

// ── Add Salary Modal ──────────────────────────────────────────

function AddSalaryModal({
  year,
  month,
  onClose,
}: {
  year: number;
  month: number;
  onClose: () => void;
}) {
  const [form, setForm] = useState<CreateSalaryPayload>({
    year,
    month,
    amount: '' as unknown as number,
    company: '',
    incomeType: 'fixed',
    paymentDay: undefined,
    received: false,
  });

  const create = useCreateSalary();

  function handleSave() {
    create.mutate(
      { ...form, amount: Number(form.amount) },
      {
        onSuccess: () => { toast.success('Renda cadastrada'); onClose(); },
        onError: () => toast.error('Erro ao cadastrar renda'),
      },
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Nova Renda</h2>
        <div className="space-y-3">
          <div>
            <label className="label">Empresa / Fonte</label>
            <input
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="input"
              placeholder="Ex: Empresa LTDA"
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
              <label className="label">Dia de Pagamento</label>
              <input
                type="number"
                min={1}
                max={31}
                value={form.paymentDay ?? ''}
                onChange={(e) => setForm({ ...form, paymentDay: e.target.value ? Number(e.target.value) : undefined })}
                className="input"
                placeholder="Ex: 5"
              />
            </div>
          </div>
          <div>
            <label className="label">Tipo de Renda</label>
            <select
              value={form.incomeType}
              onChange={(e) => setForm({ ...form, incomeType: e.target.value as 'fixed' | 'variable' })}
              className="input"
            >
              <option value="fixed">Fixa</option>
              <option value="variable">Variável</option>
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.received}
              onChange={(e) => setForm({ ...form, received: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300 text-brand-600"
            />
            <span className="text-sm text-gray-700">Já recebido</span>
          </label>
        </div>
        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={create.isPending || !form.amount}
            className="btn-primary flex-1"
          >
            {create.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
