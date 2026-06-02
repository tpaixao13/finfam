import { useState, useMemo } from 'react';
import { Plus, Check, X, Upload, Pencil, CreditCard as CardIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  useExpenses, useTogglePaid, useDeleteExpense,
  useCreateExpense, useUpdateExpense,
  type Expense, type CreateExpensePayload,
} from '@/features/expenses/api';
import { useCreditCards } from '@/features/credit-cards/api';
import { formatBRL, CATEGORY_LABELS, PAYMENT_METHOD_LABELS } from '@/lib/utils';
import { cn } from '@/lib/utils';
import { ImportModal } from './ImportModal';

const MONTH_NAMES = [
  'Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro',
];

/** Calcula mês de fatura no frontend para preview em tempo real */
function computeBillingPeriod(year: number, month: number, day: number, closingDay: number) {
  if (day <= closingDay) return { billingYear: year, billingMonth: month };
  if (month === 12) return { billingYear: year + 1, billingMonth: 1 };
  return { billingYear: year, billingMonth: month + 1 };
}

const now = new Date();

export function ExpensesPage() {
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [showForm, setShowForm]       = useState(false);
  const [showImport, setShowImport]   = useState(false);
  const [editing, setEditing]         = useState<Expense | null>(null);

  const { data, isLoading } = useExpenses(year, month);
  const togglePaid  = useTogglePaid();
  const deleteExp   = useDeleteExpense();

  const expenses = data?.items ?? [];
  const total = expenses.reduce((s, e) => s + Number(e.amount), 0);

  function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir esta despesa?')) return;
    deleteExp.mutate(id, {
      onSuccess: () => toast.success('Despesa excluída'),
      onError: () => toast.error('Erro ao excluir despesa'),
    });
  }

  function handleToggle(id: string) {
    togglePaid.mutate(id, {
      onError: () => toast.error('Erro ao atualizar status'),
    });
  }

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
          <button onClick={() => setShowImport(true)} className="btn-secondary">
            <Upload size={16} />
            Importar Extrato
          </button>
          <button onClick={() => setShowForm(true)} className="btn-primary">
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
                <td colSpan={7} className="px-4 py-12 text-center">
                  <p className="text-gray-400 mb-2">Nenhuma despesa em {month}/{year}</p>
                  <button
                    onClick={() => setShowForm(true)}
                    className="text-brand-600 text-sm font-medium hover:underline"
                  >
                    + Adicionar primeira despesa
                  </button>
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
                    <span className="flex items-center gap-1">
                      {expense.paymentMethod === 'credit_card' && expense.creditCardId && (
                        <CardIcon size={12} className="text-brand-500 shrink-0" />
                      )}
                      {PAYMENT_METHOD_LABELS[expense.paymentMethod] ?? expense.paymentMethod}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">
                    <span>{String(expense.day).padStart(2, '0')}/{String(expense.month).padStart(2, '0')}</span>
                    {expense.billingMonth && expense.billingMonth !== expense.month && (
                      <span className="ml-1 text-xs text-amber-600 font-medium">
                        →fat.{String(expense.billingMonth).padStart(2,'0')}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">
                    {formatBRL(Number(expense.amount))}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button
                      onClick={() => handleToggle(expense.id)}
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
                    <div className="flex items-center gap-2 justify-end">
                      <button
                        onClick={() => setEditing(expense)}
                        className="text-gray-400 hover:text-brand-600 transition-colors"
                        title="Editar"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(expense.id)}
                        className="text-gray-400 hover:text-red-500 transition-colors"
                        title="Excluir"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showImport && <ImportModal onClose={() => setShowImport(false)} />}

      {showForm && (
        <ExpenseModal
          year={year}
          month={month}
          onClose={() => setShowForm(false)}
        />
      )}

      {editing && (
        <ExpenseModal
          year={year}
          month={month}
          expense={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

// ── Shared modal for create + edit ────────────────────────────

function ExpenseModal({
  expense,
  year,
  month,
  onClose,
}: {
  expense?: Expense;
  year: number;
  month: number;
  onClose: () => void;
}) {
  const isEdit = !!expense;

  const [form, setForm] = useState<CreateExpensePayload>({
    description:  expense?.description  ?? '',
    amount:       expense ? Number(expense.amount) : ('' as unknown as number),
    category:     expense?.category     ?? 'other',
    paymentMethod: expense?.paymentMethod ?? 'pix',
    day:          expense?.day          ?? new Date().getDate(),
    paid:         expense?.paid         ?? false,
    notes:        expense?.notes        ?? undefined,
    year,
    month,
    creditCardId: expense?.creditCardId ?? undefined,
  });

  const { data: cards = [] } = useCreditCards();
  const create = useCreateExpense();
  const update = useUpdateExpense(expense?.id ?? '');
  const saving = create.isPending || update.isPending;

  // Preview do mês de fatura quando cartão selecionado
  const billingPreview = useMemo(() => {
    if (!form.creditCardId) return null;
    const card = cards.find((c) => c.id === form.creditCardId);
    if (!card) return null;
    const { billingYear, billingMonth } = computeBillingPeriod(
      form.year, form.month, form.day, card.closingDay,
    );
    const isSameMonth = billingYear === form.year && billingMonth === form.month;
    return { billingYear, billingMonth, isSameMonth, card };
  }, [form.creditCardId, form.day, form.month, form.year, cards]);

  function handlePaymentMethodChange(value: string) {
    // Limpa cartão se trocar para outro método
    const next: Partial<CreateExpensePayload> = { paymentMethod: value };
    if (value !== 'credit_card') next.creditCardId = undefined;
    setForm((prev) => ({ ...prev, ...next }));
  }

  async function handleSave() {
    const payload = { ...form, amount: Number(form.amount) };
    if (isEdit) {
      update.mutate(payload, {
        onSuccess: () => { toast.success('Despesa atualizada'); onClose(); },
        onError: () => toast.error('Erro ao atualizar despesa'),
      });
    } else {
      create.mutate(payload, {
        onSuccess: () => { toast.success('Despesa criada'); onClose(); },
        onError: () => toast.error('Erro ao criar despesa'),
      });
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {isEdit ? 'Editar Despesa' : 'Nova Despesa'}
        </h2>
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
                value={form.amount === ('' as unknown as number) ? '' : form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value as unknown as number })}
                className="input"
                placeholder="0,00"
              />
            </div>
            <div>
              <label className="label">Dia da compra</label>
              <input
                type="number"
                min={1}
                max={31}
                value={form.day}
                onChange={(e) => setForm({ ...form, day: Number(e.target.value) })}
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
                onChange={(e) => handlePaymentMethodChange(e.target.value)}
                className="input"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Seletor de cartão — aparece só quando paymentMethod = credit_card */}
          {form.paymentMethod === 'credit_card' && (
            <div>
              <label className="label flex items-center gap-1.5">
                <CardIcon size={13} />
                Cartão de Crédito
              </label>
              {cards.length === 0 ? (
                <p className="text-xs text-gray-400 py-1">
                  Nenhum cartão cadastrado. Vá em{' '}
                  <a href="/credit-cards" className="text-brand-600 underline">Cartões</a>{' '}
                  para adicionar.
                </p>
              ) : (
                <select
                  value={form.creditCardId ?? ''}
                  onChange={(e) => setForm({ ...form, creditCardId: e.target.value || undefined })}
                  className="input"
                >
                  <option value="">Selecione um cartão...</option>
                  {cards.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}{c.lastFourDigits ? ` (•••• ${c.lastFourDigits})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Preview de fatura */}
          {billingPreview && (
            <div className={cn(
              'rounded-lg p-3 text-xs flex items-start gap-2',
              billingPreview.isSameMonth
                ? 'bg-green-50 border border-green-200 text-green-700'
                : 'bg-amber-50 border border-amber-200 text-amber-700',
            )}>
              <CardIcon size={13} className="mt-0.5 shrink-0" />
              <span>
                {billingPreview.isSameMonth
                  ? `Entra na fatura de ${MONTH_NAMES[billingPreview.billingMonth - 1]}/${billingPreview.billingYear} (dentro do fechamento do dia ${billingPreview.card.closingDay})`
                  : `Entra na fatura de ${MONTH_NAMES[billingPreview.billingMonth - 1]}/${billingPreview.billingYear} — compra após o fechamento do dia ${billingPreview.card.closingDay}`
                }
              </span>
            </div>
          )}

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
            {saving ? 'Salvando...' : isEdit ? 'Atualizar' : 'Salvar'}
          </button>
        </div>
      </div>
    </div>
  );
}
