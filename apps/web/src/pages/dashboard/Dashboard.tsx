import { useQuery } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { formatBRL, CATEGORY_LABELS } from '@/lib/utils';
import {
  PieChart, Pie, Cell, BarChart, Bar,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';

const COLORS = ['#22c55e','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#84cc16'];

const now = new Date();
const YEAR  = now.getFullYear();
const MONTH = now.getMonth() + 1;

interface SummaryRow {
  userId: string;
  category: string;
  total: string;
  count: string;
}

export function DashboardPage() {
  const { data: summary = [], isLoading } = useQuery<SummaryRow[]>({
    queryKey: ['expenses', 'summary', YEAR, MONTH],
    queryFn: () => apiGet(`/expenses/summary?year=${YEAR}&month=${MONTH}`),
  });

  // Agrupa por categoria para o gráfico de pizza
  const byCategory = Object.entries(
    summary.reduce<Record<string, number>>((acc, row) => {
      acc[row.category] = (acc[row.category] ?? 0) + parseFloat(row.total);
      return acc;
    }, {}),
  ).map(([category, total]) => ({
    name: CATEGORY_LABELS[category] ?? category,
    value: total,
  }));

  const totalExpenses = byCategory.reduce((s, r) => s + r.value, 0);

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5">
          <p className="text-sm text-gray-500 mb-1">Total de Despesas</p>
          <p className="text-2xl font-bold text-gray-900">
            {isLoading ? '...' : formatBRL(totalExpenses)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Mês atual</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-gray-500 mb-1">Categorias</p>
          <p className="text-2xl font-bold text-gray-900">{byCategory.length}</p>
          <p className="text-xs text-gray-400 mt-1">Diferentes categorias</p>
        </div>
        <div className="card p-5">
          <p className="text-sm text-gray-500 mb-1">Lançamentos</p>
          <p className="text-2xl font-bold text-gray-900">
            {summary.reduce((s, r) => s + parseInt(r.count), 0)}
          </p>
          <p className="text-xs text-gray-400 mt-1">Despesas no mês</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pizza - categorias */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Despesas por Categoria</h2>
          {byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <PieChart>
                <Pie
                  data={byCategory}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {byCategory.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatBRL(v)} />
                <Legend formatter={(v) => v} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              {isLoading ? 'Carregando...' : 'Nenhuma despesa no mês'}
            </div>
          )}
        </div>

        {/* Barra - membros */}
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Despesas por Membro</h2>
          {byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={byCategory}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tickFormatter={(v) => `R$ ${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatBRL(v)} />
                <Bar dataKey="value" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-gray-400 text-sm">
              {isLoading ? 'Carregando...' : 'Nenhuma despesa no mês'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
