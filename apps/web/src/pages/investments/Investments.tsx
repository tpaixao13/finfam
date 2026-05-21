import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { formatBRL } from '@/lib/utils';

interface Investment {
  id: string;
  description: string;
  amount: number;
  investmentType: string;
  annualRate: number | null;
  cryptoCoin: string | null;
}

const TYPE_LABELS: Record<string, string> = {
  fixed_income: 'Renda Fixa',
  crypto: 'Cripto',
  stocks: 'Ações',
  real_estate: 'Fundos Imobiliários',
};

export function InvestmentsPage() {
  const { data: investments = [], isLoading } = useQuery<Investment[]>({
    queryKey: ['investments'],
    queryFn: () => apiGet('/investments'),
  });

  const total = investments.reduce((s, i) => s + i.amount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm text-gray-500">
          Total investido: <strong className="text-gray-900 text-lg">{formatBRL(total)}</strong>
        </h2>
      </div>

      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Descrição</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Tipo</th>
              <th className="text-left px-4 py-3 font-medium text-gray-600">Taxa/Moeda</th>
              <th className="text-right px-4 py-3 font-medium text-gray-600">Valor</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Carregando...</td></tr>
            ) : investments.length === 0 ? (
              <tr><td colSpan={4} className="px-4 py-8 text-center text-gray-400">Nenhum investimento cadastrado</td></tr>
            ) : investments.map((inv) => (
              <tr key={inv.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{inv.description}</td>
                <td className="px-4 py-3 text-gray-600">{TYPE_LABELS[inv.investmentType] ?? inv.investmentType}</td>
                <td className="px-4 py-3 text-gray-600">
                  {inv.cryptoCoin
                    ? inv.cryptoCoin.toUpperCase()
                    : inv.annualRate
                    ? `${(inv.annualRate * 100).toFixed(2)}% a.a.`
                    : '—'}
                </td>
                <td className="px-4 py-3 text-right font-medium text-gray-900">{formatBRL(inv.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
