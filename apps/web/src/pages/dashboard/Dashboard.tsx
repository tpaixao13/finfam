import { useQueries } from '@tanstack/react-query';
import { apiGet } from '@/lib/api';
import { formatBRL, CATEGORY_LABELS } from '@/lib/utils';
import { TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import {
  PieChart, Pie, Cell,
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend,
} from 'recharts';
import { useExpenseSummary } from '@/features/expenses/api';
import { useSalaries } from '@/features/salaries/api';

const COLORS = ['#22c55e','#3b82f6','#f59e0b','#ef4444','#8b5cf6','#06b6d4','#ec4899','#84cc16'];

const now   = new Date();
const YEAR  = now.getFullYear();
const MONTH = now.getMonth() + 1;

function last6Months() {
  return Array.from({ length: 6 }, (_, i) => {
    const d = new Date(YEAR, MONTH - 1 - (5 - i), 1);
    return {
      year:  d.getFullYear(),
      month: d.getMonth() + 1,
      label: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
    };
  });
}
const MONTHS_RANGE = last6Months();

interface SummaryRow { userId: string; category: string; total: string; count: string }
interface Salary { id: string; amount: number }

export function DashboardPage() {
  const { data: summary = [], isLoading: loadingSummary } = useExpenseSummary(YEAR, MONTH);
  const { data: salaries = [], isLoading: loadingSalaries } = useSalaries(YEAR, MONTH);

  // 6-month trend: 6 expense summaries + 6 salary lists = 12 parallel queries
  const trendResults = useQueries({
    queries: [
      ...MONTHS_RANGE.map(({ year, month }) => ({
        queryKey: ['expenses', 'summary', year, month],
        queryFn: () => apiGet<SummaryRow[]>(`/expenses/summary?year=${year}&month=${month}`),
      })),
      ...MONTHS_RANGE.map(({ year, month }) => ({
        queryKey: ['salaries', year, month],
        queryFn: () => apiGet<Salary[]>(`/salaries?year=${year}&month=${month}`),
      })),
    ],
  });

  const trendExpenseResults = trendResults.slice(0, 6);
  const trendSalaryResults  = trendResults.slice(6, 12);

  const trendData = MONTHS_RANGE.map(({ label }, i) => {
    const expRows = (trendExpenseResults[i].data as SummaryRow[] | undefined) ?? [];
    const salRows = (trendSalaryResults[i].data as Salary[] | undefined) ?? [];
    return {
      label,
      expenses: expRows.reduce((s, r) => s + parseFloat(r.total), 0),
      income:   salRows.reduce((s, r) => s + Number(r.amount), 0),
    };
  });

  // Current month aggregations
  const byCategory = Object.entries(
    summary.reduce<Record<string, number>>((acc, row) => {
      acc[row.category] = (acc[row.category] ?? 0) + parseFloat(row.total);
      return acc;
    }, {}),
  ).map(([category, total]) => ({ name: CATEGORY_LABELS[category] ?? category, value: total }));

  const totalExpenses = byCategory.reduce((s, r) => s + r.value, 0);
  const totalIncome   = salaries.reduce((s, r) => s + Number(r.amount), 0);
  const balance       = totalIncome - totalExpenses;
  const isLoading     = loadingSummary || loadingSalaries;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard
          title="Total de Receitas"
          value={isLoading ? '...' : formatBRL(totalIncome)}
          sub="Mês atual"
          icon={<TrendingUp size={20} className="text-green-600" />}
          accent="green"
        />
        <KpiCard
          title="Total de Despesas"
          value={isLoading ? '...' : formatBRL(totalExpenses)}
          sub="Mês atual"
          icon={<TrendingDown size={20} className="text-red-500" />}
          accent="red"
        />
        <KpiCard
          title="Saldo do Mês"
          value={isLoading ? '...' : formatBRL(balance)}
          sub={balance >= 0 ? 'Positivo' : 'Negativo'}
          icon={<Wallet size={20} className={balance >= 0 ? 'text-brand-600' : 'text-amber-500'} />}
          accent={balance >= 0 ? 'brand' : 'amber'}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Receita vs Despesa (6 meses)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={trendData} barCategoryGap="30%">
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} tick={{ fontSize: 11 }} width={40} />
              <Tooltip formatter={(v: number) => formatBRL(v)} />
              <Legend />
              <Bar dataKey="income"   name="Receita"  fill="#22c55e" radius={[3, 3, 0, 0]} />
              <Bar dataKey="expenses" name="Despesas" fill="#ef4444" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Despesas por Categoria</h2>
          {byCategory.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <PieChart>
                <Pie
                  data={byCategory}
                  cx="50%" cy="50%"
                  innerRadius={55} outerRadius={95}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {byCategory.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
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
      </div>

      {/* Category breakdown */}
      {byCategory.length > 0 && (
        <div className="card p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Detalhamento por Categoria</h2>
          <div className="space-y-2">
            {[...byCategory].sort((a, b) => b.value - a.value).map(({ name, value }, i) => (
              <div key={name} className="flex items-center gap-3">
                <div className="w-3 h-3 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
                <div className="flex-1 flex items-center justify-between text-sm">
                  <span className="text-gray-700">{name}</span>
                  <div className="flex items-center gap-4">
                    <div className="w-32 bg-gray-100 rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${Math.round((value / totalExpenses) * 100)}%`,
                          background: COLORS[i % COLORS.length],
                        }}
                      />
                    </div>
                    <span className="font-medium text-gray-900 w-24 text-right">{formatBRL(value)}</span>
                    <span className="text-gray-400 w-10 text-right">
                      {Math.round((value / totalExpenses) * 100)}%
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({
  title, value, sub, icon, accent,
}: {
  title: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accent: 'green' | 'red' | 'brand' | 'amber';
}) {
  const bg = { green: 'bg-green-50', red: 'bg-red-50', brand: 'bg-brand-50', amber: 'bg-amber-50' };
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between mb-3">
        <p className="text-sm text-gray-500">{title}</p>
        <div className={`w-8 h-8 rounded-lg ${bg[accent]} flex items-center justify-center`}>{icon}</div>
      </div>
      <p className="text-2xl font-bold text-gray-900">{value}</p>
      <p className="text-xs text-gray-400 mt-1">{sub}</p>
    </div>
  );
}
