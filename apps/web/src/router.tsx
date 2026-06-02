import { createBrowserRouter, Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/stores/auth.store';
import { Layout } from '@/components/layout/Layout';
import { LoginPage } from '@/pages/auth/Login';
import { RegisterPage } from '@/pages/auth/Register';
import { DashboardPage } from '@/pages/dashboard/Dashboard';
import { ExpensesPage } from '@/pages/expenses/Expenses';
import { SalariesPage } from '@/pages/salaries/Salaries';
import { InvestmentsPage } from '@/pages/investments/Investments';
import { SettingsPage } from '@/pages/settings/Settings';
import { TrialExpiredPage } from '@/pages/auth/TrialExpired';
import { AdminPage } from '@/pages/admin/AdminPage';
import { CreditCardsPage } from '@/pages/credit-cards/CreditCards';

function ProtectedRoute() {
  const { isAuthenticated, isTrialExpired } = useAuthStore();

  if (!isAuthenticated()) return <Navigate to="/login" replace />;
  if (isTrialExpired()) return <Navigate to="/trial-expired" replace />;

  return <Outlet />;
}

function GuestRoute() {
  const { isAuthenticated } = useAuthStore();
  if (isAuthenticated()) return <Navigate to="/" replace />;
  return <Outlet />;
}

export const router = createBrowserRouter([
  {
    element: <GuestRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    path: '/trial-expired',
    element: <TrialExpiredPage />,
  },
  {
    path: '/admin',
    element: <AdminPage />,
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/',             element: <DashboardPage /> },
          { path: '/expenses',      element: <ExpensesPage /> },
          { path: '/credit-cards', element: <CreditCardsPage /> },
          { path: '/salaries',     element: <SalariesPage /> },
          { path: '/investments',  element: <InvestmentsPage /> },
          { path: '/settings',     element: <SettingsPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
