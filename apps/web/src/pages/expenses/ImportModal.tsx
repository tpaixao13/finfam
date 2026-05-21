import { useState, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, X, FileText, AlertCircle } from 'lucide-react';
import { api, apiPost } from '@/lib/api';
import { formatBRL, CATEGORY_LABELS } from '@/lib/utils';
import { cn } from '@/lib/utils';

type ImportSource = 'nubank' | 'ofx' | 'c6';

interface PreviewItem {
  day: number;
  month: number;
  year: number;
  description: string;
  amount: number;
  paymentMethod: string;
  suggestedCategory: string;
}

const SOURCES: { id: ImportSource; label: string; accept: string; hint: string }[] = [
  {
    id: 'nubank',
    label: 'Nubank CSV',
    accept: '.csv',
    hint: 'Fatura ou extrato exportado do app Nubank',
  },
  {
    id: 'ofx',
    label: 'OFX (Itaú, Bradesco, BB...)',
    accept: '.ofx,.qfx',
    hint: 'Extrato OFX exportado do internet banking',
  },
  {
    id: 'c6',
    label: 'C6 Bank PDF',
    accept: '.pdf',
    hint: 'Extrato PDF da conta corrente C6',
  },
];

interface Props {
  onClose: () => void;
  defaultUserId?: string;
}

export function ImportModal({ onClose, defaultUserId }: Props) {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep]         = useState<'select' | 'preview'>('select');
  const [source, setSource]     = useState<ImportSource>('nubank');
  const [file, setFile]         = useState<File | null>(null);
  const [preview, setPreview]   = useState<PreviewItem[]>([]);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [error, setError]       = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Categorias editáveis pelo usuário antes de salvar
  const [editedCategories, setEditedCategories] = useState<Record<number, string>>({});

  const saveMutation = useMutation({
    mutationFn: (items: PreviewItem[]) =>
      apiPost('/expenses/import/save', {
        items: items.map((item, i) => ({
          ...item,
          suggestedCategory: editedCategories[i] ?? item.suggestedCategory,
          userId: defaultUserId,
        })),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['expenses'] });
      onClose();
    },
  });

  async function handleUpload() {
    if (!file) return;
    setError(null);
    setUploading(true);

    const form = new FormData();
    form.append('file', file);

    try {
      const { data } = await api.post<PreviewItem[]>(
        `/expenses/import/${source}/preview`,
        form,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      setPreview(data);
      setSelected(new Set(data.map((_, i) => i)));
      setStep('preview');
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ??
        'Erro ao processar o arquivo';
      setError(String(msg));
    } finally {
      setUploading(false);
    }
  }

  function toggleAll() {
    if (selected.size === preview.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(preview.map((_, i) => i)));
    }
  }

  function toggleItem(i: number) {
    const next = new Set(selected);
    next.has(i) ? next.delete(i) : next.add(i);
    setSelected(next);
  }

  function handleSave() {
    const items = preview.filter((_, i) => selected.has(i));
    saveMutation.mutate(items);
  }

  const currentSource = SOURCES.find((s) => s.id === source)!;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="card w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-200 shrink-0">
          <h2 className="text-lg font-semibold text-gray-900">
            {step === 'select' ? 'Importar Extrato Bancário' : `Preview — ${selected.size} de ${preview.length} selecionadas`}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">

          {/* ── STEP 1: Seleção de banco + arquivo ─────────────────────── */}
          {step === 'select' && (
            <div className="space-y-5">
              {/* Seleção do banco */}
              <div>
                <label className="label">Banco / Formato</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {SOURCES.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => { setSource(s.id); setFile(null); setError(null); }}
                      className={cn(
                        'border rounded-lg p-4 text-left transition-colors',
                        source === s.id
                          ? 'border-brand-500 bg-brand-50 ring-1 ring-brand-500'
                          : 'border-gray-200 hover:border-gray-300 bg-white',
                      )}
                    >
                      <p className="font-medium text-sm text-gray-900">{s.label}</p>
                      <p className="text-xs text-gray-500 mt-1">{s.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Upload de arquivo */}
              <div>
                <label className="label">Arquivo</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    'border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors',
                    file
                      ? 'border-brand-400 bg-brand-50'
                      : 'border-gray-300 hover:border-gray-400 bg-gray-50',
                  )}
                >
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <FileText size={24} className="text-brand-600" />
                      <div className="text-left">
                        <p className="font-medium text-sm text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">
                          {(file.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <Upload size={32} className="mx-auto text-gray-400 mb-2" />
                      <p className="text-sm text-gray-600">
                        Clique para selecionar ou arraste o arquivo
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        {currentSource.accept.toUpperCase().replace(/\./g, '').replace(',', ', ')}
                        {' '}· máx 10 MB
                      </p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={currentSource.accept}
                  className="hidden"
                  onChange={(e) => {
                    setFile(e.target.files?.[0] ?? null);
                    setError(null);
                  }}
                />
              </div>

              {/* Erro */}
              {error && (
                <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </div>
          )}

          {/* ── STEP 2: Preview das transações ─────────────────────────── */}
          {step === 'preview' && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">
                Revise as transações, ajuste categorias se necessário, e desmarque as que não quer importar.
              </p>

              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-3 py-2 w-8">
                      <input
                        type="checkbox"
                        checked={selected.size === preview.length}
                        onChange={toggleAll}
                        className="w-4 h-4 rounded border-gray-300 text-brand-600"
                      />
                    </th>
                    <th className="text-left px-3 py-2 font-medium text-gray-600">Data</th>
                    <th className="text-left px-3 py-2 font-medium text-gray-600">Descrição</th>
                    <th className="text-left px-3 py-2 font-medium text-gray-600">Categoria</th>
                    <th className="text-right px-3 py-2 font-medium text-gray-600">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {preview.map((item, i) => (
                    <tr
                      key={i}
                      className={cn(
                        'transition-colors',
                        selected.has(i) ? 'bg-white' : 'bg-gray-50 opacity-50',
                      )}
                    >
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          checked={selected.has(i)}
                          onChange={() => toggleItem(i)}
                          className="w-4 h-4 rounded border-gray-300 text-brand-600"
                        />
                      </td>
                      <td className="px-3 py-2 text-gray-600 whitespace-nowrap">
                        {String(item.day).padStart(2, '0')}/
                        {String(item.month).padStart(2, '0')}/
                        {item.year}
                      </td>
                      <td className="px-3 py-2 text-gray-900 max-w-[200px] truncate">
                        {item.description}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          value={editedCategories[i] ?? item.suggestedCategory}
                          onChange={(e) =>
                            setEditedCategories({ ...editedCategories, [i]: e.target.value })
                          }
                          className="text-xs border border-gray-200 rounded px-2 py-1 bg-white"
                        >
                          {Object.entries(CATEGORY_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>{v}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2 text-right font-medium text-gray-900 whitespace-nowrap">
                        {formatBRL(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {saveMutation.isError && (
                <div className="flex items-start gap-2 bg-red-50 text-red-700 text-sm px-4 py-3 rounded-lg border border-red-200">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />
                  <span>Erro ao salvar. Tente novamente.</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-3 p-5 border-t border-gray-200 shrink-0">
          {step === 'preview' && (
            <button
              onClick={() => { setStep('select'); setPreview([]); }}
              className="btn-secondary"
            >
              Voltar
            </button>
          )}
          <div className="flex-1" />
          <button onClick={onClose} className="btn-secondary">Cancelar</button>

          {step === 'select' ? (
            <button
              onClick={handleUpload}
              disabled={!file || uploading}
              className="btn-primary"
            >
              {uploading ? 'Processando...' : 'Processar arquivo'}
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={selected.size === 0 || saveMutation.isPending}
              className="btn-primary"
            >
              {saveMutation.isPending
                ? 'Salvando...'
                : `Importar ${selected.size} despesa${selected.size !== 1 ? 's' : ''}`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
