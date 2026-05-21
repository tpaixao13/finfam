import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react';
import { apiGet, apiPatch } from '@/lib/api';
import { formatBRL } from '@/lib/utils';

interface Salary {
  id: string;
  userId: string;
  company: string | null;
  amount: number;
  incomeType: 'fixed' | 'variable';
  received: boolean;
}

const now = new Date();

export function SalariesPage() {
  const qc = useQueryClient();
  const [year, setYear]   = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);

  const { data: salaries = [], isLoading } = useQuery<Salary[]>({
    queryKey: ['salaries', year, month],
    queryFn: () => apiGet(`/salaries?year=${year}&month=${month}`),
  });

  const toggle = useMutation({
    mutationFn: (id: string) => apiPatch(`/salaries/${id}/toggle-received`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['salaries'] }),
  });

  const total = salaries.reduce((s, r) => s + r.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <select value={month} onChange={(e) => setMonth(Number(e.target.value))} className="input w-auto">
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i, 1).toLocaleDateString('pt-BR', { month: 'long' })}
              </option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="input w-auto">
            {[2024, 2025, 2026, 2027].map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <span className="text-sm text-gray-500">
          Total: <strong className="text-gray-900">{formatBRL(total)}</strong>
        </span>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Empresa</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Tipo</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Valor</th>
              <th className="text-center px-4 py-3 font-medium text-gray-600">Recebido</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : salaries.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Nenhuma renda em {month}/{year}</td></tr>
            ) : salaries.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{s.company ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{s.incomeType === 'fixed' ? 'Fixa' : 'Variável'}</td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{formatBRL(s.amount)}</td>
                <td className="px-4 py-3 text-center">
                  <button
                    onClick={() => toggle.mutate(s.id)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center mx-auto transition-colors ${
                      s.received ? 'bg-brand-600 border-brand-600 text-white' : 'border-gray-300 hover:border-brand-400'
                    }`}
                  >
                    {s.received && <Check size={12} />}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
