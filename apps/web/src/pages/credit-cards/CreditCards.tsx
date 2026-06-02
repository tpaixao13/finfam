import { useState } from 'react';
import { Plus, Pencil, X, CreditCard as CardIcon } from 'lucide-react';
import { toast } from 'sonner';
import {
  useCreditCards, useCreateCreditCard, useUpdateCreditCard, useDeleteCreditCard,
  type CreditCard, type CreateCreditCardPayload,
} from '@/features/credit-cards/api';

// ── Constantes ────────────────────────────────────────────────

const BANK_OPTIONS = [
  { value: 'nubank',    label: 'Nubank' },
  { value: 'itau',      label: 'Itaú' },
  { value: 'bradesco',  label: 'Bradesco' },
  { value: 'santander', label: 'Santander' },
  { value: 'bb',        label: 'Banco do Brasil' },
  { value: 'caixa',     label: 'Caixa' },
  { value: 'inter',     label: 'Inter' },
  { value: 'c6',        label: 'C6 Bank' },
  { value: 'xp',        label: 'XP' },
  { value: 'btg',       label: 'BTG' },
  { value: 'other',     label: 'Outro' },
];

const COLOR_OPTIONS = [
  { value: 'gray',    label: 'Cinza',    bg: 'bg-gray-500'   },
  { value: 'purple',  label: 'Roxo',     bg: 'bg-purple-500' },
  { value: 'blue',    label: 'Azul',     bg: 'bg-blue-500'   },
  { value: 'green',   label: 'Verde',    bg: 'bg-green-500'  },
  { value: 'red',     label: 'Vermelho', bg: 'bg-red-500'    },
  { value: 'orange',  label: 'Laranja',  bg: 'bg-orange-500' },
  { value: 'pink',    label: 'Rosa',     bg: 'bg-pink-500'   },
  { value: 'yellow',  label: 'Amarelo',  bg: 'bg-yellow-500' },
];

const COLOR_MAP: Record<string, string> = Object.fromEntries(
  COLOR_OPTIONS.map((c) => [c.value, c.bg]),
);

function ordinal(n: number): string {
  return `dia ${n}`;
}

// ── Página principal ──────────────────────────────────────────

export function CreditCardsPage() {
  const [showForm, setShowForm]   = useState(false);
  const [editing, setEditing]     = useState<CreditCard | null>(null);

  const { data: cards = [], isLoading } = useCreditCards();
  const deleteCard = useDeleteCreditCard();

  function handleDelete(card: CreditCard) {
    if (!confirm(`Excluir cartão "${card.name}"? As despesas vinculadas não serão afetadas.`)) return;
    deleteCard.mutate(card.id, {
      onSuccess: () => toast.success('Cartão excluído'),
      onError: () => toast.error('Erro ao excluir cartão'),
    });
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Cartões de Crédito</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Gerencie seus cartões e o dia de fechamento de cada fatura
          </p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary">
          <Plus size={16} />
          Novo Cartão
        </button>
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="card p-8 text-center text-gray-400">Carregando...</div>
      ) : cards.length === 0 ? (
        <div className="card p-12 text-center">
          <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mx-auto mb-3">
            <CardIcon size={24} className="text-gray-400" />
          </div>
          <p className="text-gray-500 font-medium">Nenhum cartão cadastrado</p>
          <p className="text-sm text-gray-400 mt-1 mb-4">
            Adicione seus cartões para controlar as faturas automaticamente
          </p>
          <button onClick={() => setShowForm(true)} className="btn-primary mx-auto">
            <Plus size={16} />
            Adicionar Cartão
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card) => (
            <CardTile
              key={card.id}
              card={card}
              onEdit={() => setEditing(card)}
              onDelete={() => handleDelete(card)}
            />
          ))}
        </div>
      )}

      {showForm && (
        <CardModal onClose={() => setShowForm(false)} />
      )}
      {editing && (
        <CardModal card={editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

// ── Tile do cartão ────────────────────────────────────────────

function CardTile({
  card, onEdit, onDelete,
}: {
  card: CreditCard;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const colorBg = COLOR_MAP[card.color] ?? 'bg-gray-500';

  return (
    <div className="card overflow-hidden">
      {/* Topo colorido */}
      <div className={`${colorBg} h-2`} />
      <div className="p-4">
        <div className="flex items-start justify-between mb-3">
          <div>
            <p className="font-semibold text-gray-900">{card.name}</p>
            {card.lastFourDigits && (
              <p className="text-xs text-gray-400 font-mono">•••• {card.lastFourDigits}</p>
            )}
            {card.bank && (
              <p className="text-xs text-gray-500 mt-0.5">
                {BANK_OPTIONS.find((b) => b.value === card.bank)?.label ?? card.bank}
              </p>
            )}
          </div>
          <div className="flex gap-1">
            <button
              onClick={onEdit}
              className="text-gray-400 hover:text-brand-600 transition-colors p-1"
              title="Editar"
            >
              <Pencil size={14} />
            </button>
            <button
              onClick={onDelete}
              className="text-gray-400 hover:text-red-500 transition-colors p-1"
              title="Excluir"
            >
              <X size={15} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-3 pt-3 border-t border-gray-100">
          <div className="text-center">
            <p className="text-xs text-gray-400">Melhor dia p/ compra</p>
            <p className="text-lg font-bold text-gray-900">{ordinal(card.closingDay)}</p>
            <p className="text-xs text-gray-400">fecha a fatura</p>
          </div>
          <div className="text-center">
            <p className="text-xs text-gray-400">Vencimento</p>
            <p className="text-lg font-bold text-brand-600">{ordinal(card.dueDay)}</p>
            <p className="text-xs text-gray-400">do mês seguinte</p>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Modal de criação / edição ─────────────────────────────────

function CardModal({ card, onClose }: { card?: CreditCard; onClose: () => void }) {
  const isEdit = !!card;

  const [form, setForm] = useState<CreateCreditCardPayload>({
    name:           card?.name           ?? '',
    bank:           card?.bank           ?? '',
    closingDay:     card?.closingDay     ?? 10,
    dueDay:         card?.dueDay         ?? 20,
    lastFourDigits: card?.lastFourDigits ?? '',
    color:          card?.color          ?? 'gray',
  });

  const create = useCreateCreditCard();
  const update = useUpdateCreditCard(card?.id ?? '');
  const saving = create.isPending || update.isPending;

  function handleSave() {
    const payload = {
      ...form,
      bank:           form.bank           || undefined,
      lastFourDigits: form.lastFourDigits  || undefined,
    };

    if (isEdit) {
      update.mutate(payload, {
        onSuccess: () => { toast.success('Cartão atualizado'); onClose(); },
        onError: () => toast.error('Erro ao atualizar cartão'),
      });
    } else {
      create.mutate(payload, {
        onSuccess: () => { toast.success('Cartão criado'); onClose(); },
        onError: () => toast.error('Erro ao criar cartão'),
      });
    }
  }

  const closingPreview = form.closingDay > 0
    ? `Compras até o dia ${form.closingDay} entram na fatura atual; após o dia ${form.closingDay} vão para a fatura seguinte.`
    : '';

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {isEdit ? 'Editar Cartão' : 'Novo Cartão de Crédito'}
        </h2>

        <div className="space-y-4">
          {/* Nome */}
          <div>
            <label className="label">Nome do cartão</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input"
              placeholder="Ex: Nubank Roxinho"
            />
          </div>

          {/* Banco + últimos 4 dígitos */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Banco</label>
              <select
                value={form.bank ?? ''}
                onChange={(e) => setForm({ ...form, bank: e.target.value })}
                className="input"
              >
                <option value="">Selecione...</option>
                {BANK_OPTIONS.map((b) => (
                  <option key={b.value} value={b.value}>{b.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Últimos 4 dígitos</label>
              <input
                value={form.lastFourDigits ?? ''}
                onChange={(e) => setForm({ ...form, lastFourDigits: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                className="input font-mono"
                placeholder="1234"
                maxLength={4}
              />
            </div>
          </div>

          {/* Dias */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Dia de fechamento</label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.closingDay}
                onChange={(e) => setForm({ ...form, closingDay: Number(e.target.value) })}
                className="input"
              />
              <p className="text-xs text-gray-400 mt-1">Melhor dia para compra</p>
            </div>
            <div>
              <label className="label">Dia de vencimento</label>
              <input
                type="number"
                min={1}
                max={28}
                value={form.dueDay}
                onChange={(e) => setForm({ ...form, dueDay: Number(e.target.value) })}
                className="input"
              />
              <p className="text-xs text-gray-400 mt-1">Dia para pagar a fatura</p>
            </div>
          </div>

          {/* Preview da regra de fatura */}
          {closingPreview && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-700">
              {closingPreview}
            </div>
          )}

          {/* Cor */}
          <div>
            <label className="label">Cor do cartão</label>
            <div className="flex gap-2 flex-wrap">
              {COLOR_OPTIONS.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  title={c.label}
                  onClick={() => setForm({ ...form, color: c.value })}
                  className={`w-7 h-7 rounded-full ${c.bg} transition-transform ${
                    form.color === c.value ? 'ring-2 ring-offset-2 ring-gray-700 scale-110' : ''
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancelar</button>
          <button
            onClick={handleSave}
            disabled={saving || !form.name || !form.closingDay || !form.dueDay}
            className="btn-primary flex-1"
          >
            {saving ? 'Salvando...' : isEdit ? 'Atualizar' : 'Criar Cartão'}
          </button>
        </div>
      </div>
    </div>
  );
}
